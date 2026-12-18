import { test, expect, type Page } from "@playwright/test";

const UID = "uid-simulado-backstage";
const EMAIL = "backstage@exemplo.invalid";

// Token simulado só para a interface. Não é assinado e jamais será aceito no Java.
function tokenSimulado(nome: string, uid = UID, email = EMAIL) {
  const agora = Math.floor(Date.now() / 1000);
  const parte = (objeto: object) => Buffer.from(JSON.stringify(objeto)).toString("base64url");
  return parte({alg:"RS256",typ:"JWT"}) + "." + parte({iss:"https://securetoken.google.com/kiwi-testes",aud:"kiwi-testes",iat:agora,exp:agora+3600,auth_time:agora,sub:uid,user_id:uid,email,email_verified:true,name:nome,firebase:{sign_in_provider:"password"}}) + ".assinatura-simulada";
}

async function simularIdentidade(page: Page, uid = UID, email = EMAIL, nome = "Lucas de Teste") {
  let atualizacoes = 0;
  let redefinicoes = 0;
  await page.route(/identitytoolkit\.googleapis\.com\/v1\/accounts:/, async rota => {
    const url = rota.request().url();
    const user = {localId:uid,email,emailVerified:true,displayName:nome,providerUserInfo:[{providerId:"password",email,rawId:email}]};
    let resposta: object;
    let status = 200;
    if (url.includes("accounts:signInWithPassword")) resposta = {...user,idToken:tokenSimulado(nome, uid, email),refreshToken:"refresh-simulado",expiresIn:"3600",registered:true};
    else if (url.includes("accounts:lookup")) resposta = {users:[user]};
    else if (url.includes("accounts:update")) {
      const dados = rota.request().postDataJSON();
      nome = dados.displayName;
      atualizacoes++;
      resposta = {...user,displayName:nome,idToken:tokenSimulado(nome, uid, email),refreshToken:"refresh-simulado",expiresIn:"3600"};
    }
    else if (url.includes("accounts:sendOobCode")) { redefinicoes++; resposta = {email}; }
    else { status = 400; resposta = {error:{code:400,message:"OPERATION_NOT_ALLOWED"}}; }
    await rota.fulfill({status,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(resposta)});
  });
  return {atualizacoes:()=>atualizacoes,redefinicoes:()=>redefinicoes};
}

async function entrar(page: Page, email = EMAIL, primeiroNome = "Lucas") {
  await page.goto("/backstage");
  await page.getByLabel("E-mail",{exact:true}).fill(email);
  await page.getByLabel("Senha",{exact:true}).fill("Senha-simulada-teste123");
  await page.getByRole("button",{name:"Entrar",exact:true}).last().click();
  await expect(page.getByRole("heading",{name:`Olá, ${primeiroNome}.`})).toBeVisible();
}

test.beforeEach(async ({page}) => {
  if (!process.env.NEXT_PUBLIC_API_URL) return;
  await page.route(/\/api\/v1\/favoritos(?:\/[^/?]+)?(?:\?.*)?$/, async rota => {
    const headers = {"access-control-allow-origin":"*", "access-control-allow-headers":"Authorization", "access-control-allow-methods":"GET,OPTIONS"};
    if (rota.request().method() === "OPTIONS") return rota.fulfill({status:204,headers});
    return rota.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify({sucesso:true,dados:[]})});
  });
});

test("Painel autenticado exibe universos e navega sem recarregar",async ({page}) => {
  await simularIdentidade(page);
  await page.setViewportSize({width:1440,height:1000});
  await entrar(page);
  await expect(page.getByRole("heading",{name:"Explore a Kiwi."})).toBeVisible();
  await expect(page.locator(".sala-card")).toHaveCount(4);
  await page.screenshot({path:"test-results/backstage-desktop.png",fullPage:true,animations:"disabled"});
  await page.getByRole("button",{name:"Minha conta",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Minha conta."})).toBeVisible();
  await expect(page).toHaveURL(/backstage$/);
  await page.getByRole("button",{name:"Minha sala",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Olá, Lucas."})).toBeVisible();
});

test("Salvos persistem no navegador e desfazer recupera item removido",async ({page}) => {
  test.skip(!!process.env.NEXT_PUBLIC_API_URL, "Teste do modo público local.");
  await simularIdentidade(page);
  await entrar(page);
  await page.getByRole("button",{name:"Salvar Discover",exact:true}).click();
  await expect(page.getByRole("button",{name:"Remover Discover dos salvos",exact:true})).toBeVisible();
  await page.getByRole("navigation",{name:"Navegação Backstage"}).getByRole("button",{name:/Salvos/}).click();
  await expect(page.getByRole("heading",{name:"Seus salvos."})).toBeVisible();
  await expect(page.locator(".sala-card")).toHaveCount(1);
  await page.getByRole("button",{name:"Remover Discover dos salvos",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Ainda vazio."})).toBeVisible();
  await page.getByRole("button",{name:"Desfazer"}).click();
  await expect(page.locator(".sala-card")).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole("heading",{name:"Olá, Lucas."})).toBeVisible();
  await page.getByRole("navigation",{name:"Navegação Backstage"}).getByRole("button",{name:/Salvos/}).click();
  await expect(page.locator(".sala-card")).toHaveCount(1);
});

test("Perfil só confirma edição após resposta e redefinição usa a conta atual",async ({page}) => {
  const simulacao = await simularIdentidade(page);
  await entrar(page);
  await page.getByRole("button",{name:"Minha conta",exact:true}).click();
  await expect(page.getByRole("button",{name:"Salvar perfil"})).toBeDisabled();
  await page.getByLabel("Nome de exibição").fill("Kiwi Teste");
  await page.getByRole("button",{name:"Salvar perfil"}).click();
  await expect(page.getByText("Perfil atualizado.",{exact:true})).toBeVisible();
  expect(simulacao.atualizacoes()).toBe(1);
  await expect(page.getByRole("button",{name:"Salvar perfil"})).toBeDisabled();
  await page.getByRole("button",{name:"Redefinir senha"}).click();
  await expect(page.getByText("Enviamos as instruções de redefinição ao seu e-mail.",{exact:true})).toBeVisible();
  expect(simulacao.redefinicoes()).toBe(1);
  await page.getByRole("button",{name:"Minha sala",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Olá, Kiwi."})).toBeVisible();
});

test("Backstage mobile sem overflow e saída elimina sessão da interface",async ({page}) => {
  await simularIdentidade(page);
  await page.setViewportSize({width:390,height:844});
  await entrar(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  expect(await page.evaluate(()=>window.scrollY)).toBe(0);
  await page.screenshot({path:"test-results/backstage-mobile.png",fullPage:true,animations:"disabled"});
  await page.getByRole("button",{name:"Minha conta",exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  await page.screenshot({path:"test-results/backstage-conta-mobile.png",fullPage:true,animations:"disabled"});
  await page.getByRole("button",{name:"Sair da conta",exact:true}).last().click();
  await expect(page.getByRole("heading",{name:"Entre na Kiwi."})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading",{name:"Entre na Kiwi."})).toBeVisible();
});

test("Salvar pela Home funciona sem conta e guardamos só conteúdo público",async ({page}) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Salvar Radio",exact:true}).click();
  await expect(page.getByRole("button",{name:"Remover Radio dos salvos",exact:true})).toBeVisible();
  const dados = await page.evaluate(()=>localStorage.getItem("kiwi:salvos-publicos:v1"));
  expect(dados).toBe('["radio"]');
  await page.reload();
  await expect(page.getByRole("button",{name:"Remover Radio dos salvos",exact:true})).toBeVisible();
});


test("Favoritos autenticados isolam contas, respeitam erros e desfazem no servidor", async ({page}) => {
  test.skip(!process.env.NEXT_PUBLIC_API_URL, "Teste do modo autenticado com API simulada.");
  const contaA = new Set(["discover"]);
  const contaB = new Set(["tools"]);
  const dados = new Map([[UID, contaA], ["uid-conta-b", contaB]]);
  let falhar = false;
  const escritas: string[] = [];
  await page.route(/\/api\/v1\/favoritos(?:\/[^/?]+)?(?:\?.*)?$/, async rota => {
    const metodo = rota.request().method();
    const cabecalhos = {"access-control-allow-origin":"*", "access-control-allow-headers":"Authorization", "access-control-allow-methods":"GET,PUT,DELETE,OPTIONS"};
    if (metodo === "OPTIONS") return rota.fulfill({status:204,headers:cabecalhos});
    const token = rota.request().headers().authorization?.split(" ")[1];
    const uid = token ? JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).sub : "";
    const itens = dados.get(uid);
    if (!itens || falhar) return rota.fulfill({status:403,headers:cabecalhos,contentType:"application/json",body:"{}"});
    if (metodo !== "GET") {
      const id = new URL(rota.request().url()).pathname.split("/").pop()!;
      escritas.push(uid + ":" + metodo + ":" + id);
      if (metodo === "PUT") itens.add(id);
      else if (metodo === "DELETE") itens.delete(id);
    }
    await rota.fulfill({status:200,headers:cabecalhos,contentType:"application/json",body:JSON.stringify({sucesso:true,dados:[...itens]})});
  });
  await simularIdentidade(page);
  await page.goto("/");
  await page.getByRole("button",{name:"Salvar Radio",exact:true}).click();
  await entrar(page);
  await expect(page.getByRole("button",{name:"Remover Discover dos salvos",exact:true})).toBeEnabled();
  await expect(page.getByRole("button",{name:"Salvar Radio",exact:true})).toBeEnabled();
  expect(escritas).toEqual([]);
  await page.getByRole("button",{name:"Remover Discover dos salvos",exact:true}).click();
  await expect(page.getByRole("button",{name:"Desfazer"})).toBeEnabled();
  await page.getByRole("button",{name:"Desfazer"}).click();
  await expect(page.getByRole("button",{name:"Remover Discover dos salvos",exact:true})).toBeEnabled();
  expect(escritas).toEqual([UID+":DELETE:discover", UID+":PUT:discover"]);

  falhar = true;
  await page.getByRole("button",{name:"Salvar Radio",exact:true}).click();
  await expect(page.getByText("Não foi possível confirmar a alteração.",{exact:false})).toBeVisible();
  await expect(page.getByRole("button",{name:"Salvar Radio",exact:true})).toBeDisabled();
  falhar = false;
  await page.getByRole("button",{name:"Tentar novamente"}).click();
  await expect(page.getByRole("button",{name:"Salvar Radio",exact:true})).toBeEnabled();

  await page.getByRole("button",{name:"Sair da conta",exact:true}).first().click();
  await expect(page.getByRole("heading",{name:"Entre na Kiwi."})).toBeVisible();
  await page.unroute(/identitytoolkit\.googleapis\.com\/v1\/accounts:/);
  await simularIdentidade(page, "uid-conta-b", "outra@exemplo.invalid", "Outra Conta");
  await entrar(page,"outra@exemplo.invalid","Outra");
  await expect(page.getByRole("button",{name:"Remover Tools dos salvos",exact:true})).toBeEnabled();
  await expect(page.getByRole("button",{name:"Salvar Discover",exact:true})).toBeEnabled();
  await expect(page.getByRole("button",{name:"Salvar Radio",exact:true})).toBeEnabled();
  expect(await page.evaluate(()=>localStorage.getItem("kiwi:salvos-publicos:v1"))).toBe('["radio"]');
  expect([...contaB]).toEqual(["tools"]);
  expect(escritas).toHaveLength(2);
});

test("Cápsula privada só confirma após API e notifica quando liberada", async ({page}) => {
  test.skip(!process.env.NEXT_PUBLIC_API_URL, "Teste do fluxo com API simulada.");
  await simularIdentidade(page);
  const edicao = new Date().getUTCFullYear();
  const resumo = {id:"capsula-teste",edicao,criadaEm:new Date().toISOString(),aberturaEm:new Date(Date.now()+365*86400000).toISOString(),disponivel:false};
  let criada=false;
  let escritas=0;
  await page.route(/\/api\/v1\/capsulas(?:\/[^/?]+)?$/, async rota=>{
    const headers={"access-control-allow-origin":"*","access-control-allow-headers":"Authorization,Content-Type","access-control-allow-methods":"GET,POST,DELETE,OPTIONS"};
    if(rota.request().method()==="OPTIONS")return rota.fulfill({status:204,headers});
    const token=rota.request().headers().authorization;
    expect(token).toMatch(/^Bearer /);
    if(rota.request().method()==="POST"){
      const dados=rota.request().postDataJSON();
      expect(dados.musicas).toEqual(["Música A","Música B","Música C"]);
      expect(dados.memoria).toBe("Memória privada de teste");
      criada=true;escritas++;
      return rota.fulfill({status:201,headers,json:{sucesso:true,dados:resumo}});
    }
    return rota.fulfill({status:200,headers,json:{sucesso:true,dados:criada?[resumo]:[]}});
  });
  await entrar(page);
  await page.getByRole("button",{name:"Cápsula",exact:true}).click();
  await page.getByRole("button",{name:"Criar minha cápsula"}).click();
  for(const [i,letra] of ["A","B","C"].entries())await page.getByLabel("Música "+(i+1),{exact:true}).fill("Música "+letra);
  await page.getByRole("button",{name:"Continuar"}).click();
  await page.getByLabel("Uma memória",{exact:true}).fill("Memória privada de teste");
  await page.getByLabel("Uma mensagem para você").fill("Mensagem privada");
  await page.getByLabel("O que espera daqui a um ano").fill("Expectativa privada");
  await page.getByRole("button",{name:"Continuar"}).click();
  await expect(page.getByRole("button",{name:"Selar cápsula"})).toBeDisabled();
  await page.getByRole("checkbox",{name:"Entendi e quero selar minha cápsula."}).check();
  await page.getByRole("button",{name:"Selar cápsula"}).click();
  await expect(page.getByText("Sua cápsula foi selada.")).toBeVisible();
  await expect(page.getByRole("button",{name:"Selada"})).toBeDisabled();
  expect(escritas).toBe(1);
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain("Memória privada de teste");
  resumo.disponivel=true;
  await page.getByRole("button",{name:/Notificações/}).click();
  await expect(page.getByText("Sua cápsula de "+edicao+" está pronta para abrir.")).toBeVisible();
  await page.getByRole("button",{name:"Dispensar notificação"}).click();
  await expect(page.getByText("Sua cápsula de "+edicao+" está pronta para abrir.")).toHaveCount(0);
});
