import { test, expect, type Page } from "@playwright/test";

const UID = "uid-simulado-backstage";
const EMAIL = "backstage@exemplo.invalid";

// Token simulado só para a interface. Não é assinado e jamais será aceito no Java.
function tokenSimulado(nome: string) {
  const agora = Math.floor(Date.now() / 1000);
  const parte = (objeto: object) => Buffer.from(JSON.stringify(objeto)).toString("base64url");
  return parte({alg:"RS256",typ:"JWT"}) + "." + parte({iss:"https://securetoken.google.com/kiwi-testes",aud:"kiwi-testes",iat:agora,exp:agora+3600,auth_time:agora,sub:UID,user_id:UID,email:EMAIL,email_verified:true,name:nome,firebase:{sign_in_provider:"password"}}) + ".assinatura-simulada";
}

async function simularIdentidade(page: Page) {
  let nome = "Lucas de Teste";
  let atualizacoes = 0;
  let redefinicoes = 0;
  await page.route(/identitytoolkit\.googleapis\.com\/v1\/accounts:/, async rota => {
    const url = rota.request().url();
    const user = {localId:UID,email:EMAIL,emailVerified:true,displayName:nome,providerUserInfo:[{providerId:"password",email:EMAIL,rawId:EMAIL}]};
    let resposta: object;
    let status = 200;
    if (url.includes("accounts:signInWithPassword")) resposta = {...user,idToken:tokenSimulado(nome),refreshToken:"refresh-simulado",expiresIn:"3600",registered:true};
    else if (url.includes("accounts:lookup")) resposta = {users:[user]};
    else if (url.includes("accounts:update")) {
      const dados = rota.request().postDataJSON();
      nome = dados.displayName;
      atualizacoes++;
      resposta = {...user,displayName:nome,idToken:tokenSimulado(nome),refreshToken:"refresh-simulado",expiresIn:"3600"};
    }
    else if (url.includes("accounts:sendOobCode")) { redefinicoes++; resposta = {email:EMAIL}; }
    else { status = 400; resposta = {error:{code:400,message:"OPERATION_NOT_ALLOWED"}}; }
    await rota.fulfill({status,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(resposta)});
  });
  return {atualizacoes:()=>atualizacoes,redefinicoes:()=>redefinicoes};
}

async function entrar(page: Page) {
  await page.goto("/backstage");
  await page.getByLabel("E-mail",{exact:true}).fill(EMAIL);
  await page.getByLabel("Senha",{exact:true}).fill("Senha-simulada-teste123");
  await page.getByRole("button",{name:"Entrar",exact:true}).last().click();
  await expect(page.getByRole("heading",{name:"Olá, Lucas."})).toBeVisible();
}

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
