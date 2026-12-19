import { test, expect } from "@playwright/test";
test("A Home oferece acesso imediato e carrega as artes próprias", async ({page}) => {
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Cultura em movimento."})).toBeVisible();
  await expect(page.getByRole("link",{name:"Explorar Kiwi"})).toBeVisible();
  await expect(page.locator(".arte-abertura")).toHaveJSProperty("complete",true);
  await expect(page.locator(".arte-abertura")).not.toHaveJSProperty("naturalWidth",0);
  await page.screenshot({path:"test-results/home-desktop.png",fullPage:true});
});
test("Backstage alterna entre login, cadastro e recuperação sem mudar a URL", async ({page}) => {
  await page.goto("/backstage");
  await page.getByRole("button",{name:"Criar conta",exact:true}).first().click();
  await expect(page.getByRole("textbox",{name:"Nome"})).toBeVisible();
  await expect(page).toHaveURL(/backstage$/);
  await page.getByRole("textbox",{name:"E-mail"}).fill("teste");
  await expect(page.locator(".backstage-form").getByRole("alert")).toHaveText("Informe um e-mail válido.");
  await page.getByRole("button",{name:"Entrar",exact:true}).first().click();
  await page.getByRole("button",{name:"Esqueceu sua senha?"}).click();
  await expect(page.getByRole("heading",{name:"Recuperar senha."})).toBeVisible();
  await expect(page.getByRole("button",{name:"Enviar instruções"})).toBeDisabled();
});
test("O menu mobile navega sem estourar a largura", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await page.getByRole("button",{name:"Abrir menu"}).click();
  await page.getByRole("navigation",{name:"Menu",exact:true}).getByText("Tools",{exact:true}).click();
  await expect(page).toHaveURL(/#tools$/);
  const semOverflow=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
  expect(semOverflow).toBeTruthy();
  await page.goto("/");
  await page.screenshot({path:"test-results/home-mobile.png",fullPage:true});
});
test("Ferramentas calculam contraste local", async ({page}) => {
  await page.goto("/tools");
  await expect(page.getByRole("heading",{name:"Contraste",exact:true})).toBeVisible();
  await page.locator("input[type=color]").first().fill("#ffffff");
  await page.locator("input[type=color]").last().fill("#000000");
  await expect(page.getByText("21.00:1")).toBeVisible();
});

test("Tema escuro é aplicado e preservado após recarregar", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await page.getByRole("button",{name:"Ativar tema escuro"}).click();
  await expect(page.locator("html")).toHaveAttribute("data-tema","escuro");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-tema","escuro");
  await page.getByRole("button",{name:"Ativar tema claro"}).click();
  await expect(page.locator("html")).toHaveAttribute("data-tema","claro");
});

test("Dock mobile flutua, abre busca e recolhe na rolagem", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await expect(page.locator(".cabecalho").getByRole("button",{name:"Buscar"})).toBeVisible();
  await expect(page.locator(".cabecalho").getByRole("button",{name:"Ativar tema escuro"})).toBeVisible();
  await expect(page.locator(".cabecalho").getByRole("link",{name:"Backstage"})).toBeVisible();
  const indiceInicio = await page.locator(".dock-botoes").getByRole("link",{name:"Início"}).evaluate(elemento =>
    Array.from(elemento.parentElement?.children ?? []).indexOf(elemento));
  expect(indiceInicio).toBe(2);
  await page.getByRole("navigation",{name:"Navegação móvel"}).getByRole("button",{name:"Buscar"}).click();
  await page.getByRole("textbox",{name:"Buscar universos"}).fill("tools");
  await expect(page.locator(".dock-resultados").getByText("Tools",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Fechar busca"}).click();
  await page.evaluate(()=>window.scrollTo({top:550,behavior:"instant"}));
  await page.waitForFunction(()=>document.querySelector(".dock-movel")?.classList.contains("compacto"));
  const caixaDock = await page.locator(".dock-movel").boundingBox();
  const caixaInicio = await page.locator(".dock-inicio").boundingBox();
  expect(caixaDock?.width).toBe(76);
  expect(caixaInicio && caixaDock).toBeTruthy();
  expect(caixaInicio!.x + caixaInicio!.width/2).toBeCloseTo(caixaDock!.x + caixaDock!.width/2,0);
  const estadoCompacto = await page.evaluate(()=>Array.from(document.querySelectorAll(".dock-botoes>a,.dock-botoes>button")).map(item=>{
    const estilo = getComputedStyle(item);
    const matriz = new DOMMatrix(estilo.transform);
    return {deslocamento:matriz.e, opacidade:Number(estilo.opacity)};
  }));
  expect(estadoCompacto[0].deslocamento).toBeGreaterThan(0);
  expect(estadoCompacto[1].deslocamento).toBeGreaterThan(0);
  expect(estadoCompacto[2].deslocamento).toBe(0);
  expect(estadoCompacto[3].deslocamento).toBeLessThan(0);
  expect(estadoCompacto[4].deslocamento).toBeLessThan(0);
  estadoCompacto.forEach((item,index)=>expect(item.opacidade).toBe(index === 2 ? 1 : 0));
  const interacoes = await page.evaluate(()=>Array.from(document.querySelectorAll(".dock-botoes>a,.dock-botoes>button")).map(item=>({
    pointerEvents:getComputedStyle(item).pointerEvents,
    ariaHidden:item.getAttribute("aria-hidden"),
    tabIndex:item instanceof HTMLElement ? item.tabIndex : -1
  })));
  interacoes.forEach((item,index)=>{
    expect(item.pointerEvents).toBe(index === 2 ? "auto" : "none");
    expect(item.ariaHidden).toBe(index === 2 ? null : "true");
    expect(item.tabIndex).toBe(index === 2 ? 0 : -1);
  });
  await page.waitForTimeout(200);
  await expect(page.locator(".dock-movel")).toHaveClass(/compacto/);
  await expect(page.locator(".dock-movel")).not.toHaveClass(/compacto/,{timeout:500});
  await page.evaluate(()=>window.scrollTo({top:500,behavior:"instant"}));
  await page.waitForFunction(()=>window.scrollY>=400);
  await page.waitForFunction(()=>document.querySelector(".dock-movel")?.classList.contains("compacto"));
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await page.waitForFunction(()=>window.scrollY===0);
  await page.evaluate(()=>window.dispatchEvent(new Event("scroll")));
  await expect(page.locator(".dock-movel")).not.toHaveClass(/compacto/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test("Dock mobile compacta em rolagem lenta", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await page.evaluate(()=>window.scrollTo({top:120,behavior:"instant"}));
  await page.waitForTimeout(100);
  await page.evaluate(()=>window.scrollTo({top:240,behavior:"instant"}));
  await page.waitForTimeout(100);
  await page.evaluate(()=>window.scrollTo({top:360,behavior:"instant"}));
  await expect(page.locator(".dock-movel")).toHaveClass(/compacto/);
  await expect(page.locator(".dock-movel")).not.toHaveClass(/compacto/,{timeout:500});
});

test("Dock mobile preserva toque prolongado no menu", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  const menu = page.getByRole("button",{name:"Abrir menu"});
  await menu.dispatchEvent("pointerdown",{pointerType:"touch",isPrimary:true,button:0});
  await page.waitForTimeout(500);
  await expect(page.getByRole("navigation",{name:"Menu",exact:true})).toBeVisible();
  await menu.dispatchEvent("pointerup",{pointerType:"touch",isPrimary:true,button:0});
});
