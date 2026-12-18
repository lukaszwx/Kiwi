import { test, expect } from "@playwright/test";

// O teste intercepta o serviço de identidade; não cria contas, não dispara
// e-mails reais e não depende de dados pessoais nem de credenciais de teste.
test("Login inválido apresenta feedback sem expor a existência da conta", async ({page}) => {
  let tentativas = 0;
  await page.route(/identitytoolkit\.googleapis\.com\/v1\/accounts:signInWithPassword/, async rota => {
    tentativas++;
    await rota.fulfill({status:400, contentType:"application/json", headers:{"access-control-allow-origin":"*"}, body:JSON.stringify({error:{code:400,message:"INVALID_LOGIN_CREDENTIALS"}})});
  });
  await page.goto("/backstage");
  await page.getByLabel("E-mail",{exact:true}).fill("teste@exemplo.invalid");
  await page.getByLabel("Senha",{exact:true}).fill("senha-invalida-teste");
  const botao = page.getByRole("button",{name:"Entrar",exact:true}).last();
  await expect(botao).toBeEnabled();
  await botao.click();
  await expect(page.locator(".backstage-form").getByRole("alert")).toHaveText("Não foi possível entrar. Confira seus dados ou recupere a senha.");
  expect(tentativas).toBe(1);
});

test("Recuperação de senha apresenta confirmação genérica", async ({page}) => {
  let tentativas = 0;
  await page.route(/identitytoolkit\.googleapis\.com\/v1\/accounts:sendOobCode/, async rota => {
    tentativas++;
    await rota.fulfill({status:200,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify({email:"teste@exemplo.invalid"})});
  });
  await page.goto("/backstage");
  await page.getByRole("button",{name:"Esqueceu sua senha?"}).click();
  await page.getByLabel("E-mail",{exact:true}).fill("teste@exemplo.invalid");
  await page.getByRole("button",{name:"Enviar instruções"}).click();
  await expect(page.getByRole("status")).toHaveText("Se houver uma conta, você receberá instruções por e-mail.");
  expect(tentativas).toBe(1);
});

test("Cadastro impede senha curta e explica o motivo", async ({page}) => {
  await page.goto("/backstage");
  await page.getByRole("button",{name:"Criar conta",exact:true}).first().click();
  await page.getByLabel("Nome",{exact:true}).fill("Teste");
  await page.getByLabel("E-mail",{exact:true}).fill("teste@exemplo.invalid");
  await page.getByLabel("Senha",{exact:true}).fill("curta");
  await expect(page.getByText("Use pelo menos 12 caracteres.")).toBeVisible();
  await expect(page.getByRole("button",{name:"Criar conta",exact:true}).last()).toBeDisabled();
});
