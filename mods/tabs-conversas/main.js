// Barra de abas do layout main-conversas: as abas do Herdr 0.1.20 (abas.js) com os botões Conversas e Conexão,
// mais o que precisa rodar com o app aberto: o Ctrl+V com imagem, o religar da ponte e o tema da página.
import { View } from "gpui-kit";
import { run, theme, settings, nextCommand, focused, hc, checking, appHome, readTextFile, writeTextFile } from "herdr";
import { Abas } from "./abas.js";

// Ctrl+V de terminal (keys.json: "ctrl-v": "tabs-conversas.colar"). Com texto no clipboard, ou
// num terminal de outra máquina, faz o mesmo que o terminal.paste_image do Herdr. Num terminal
// local com só uma imagem no clipboard, o terminal.paste_image do Windows não faz nada: aí manda
// Alt+V ao programa, a tecla com que o Claude Code no Windows lê a imagem do clipboard.
// Mora aqui porque um <mod>.<comando> só chega a mods na tela, e a barra de abas sempre está.
async function colar(cx) {
  const t = focused()?.terminal;
  if (!t || t.includes("/") || cx.read_from_clipboard() !== undefined) return run("terminal.paste_image");
  await hc(["keys", t, "alt+v"]);
}

// Conexão (mod conexao), copia mínima de conexao/boot.js (um mod não importa de fora da própria pasta).
// Com pareamento válido (token, sem erro) e a ponte fora do ar, liga de novo; um terminal terminado sai antes.
// "desligado" no ponte.json: o usuário clicou "Desconectar" no painel; fica desligada até "Conectar".
async function religarSePareado() {
  let c = null;
  try { c = JSON.parse((await readTextFile(`${appHome()}/data/conexao/ponte.json`)) ?? "null"); } catch { /* sem pareamento */ }
  if (!c?.token || c.erro || c.desligado) return;
  const r = await hc(["get", "herdr-ponte", "--json"]).catch(() => null);
  let antigo = null;
  try { antigo = r?.code === 0 ? JSON.parse(r.stdout) : null; } catch { /* ilegível: como se não existisse */ }
  if (antigo?.state === "live") return;
  if (antigo?.state) await hc(["rm", "herdr-ponte"]);
  const e = await hc(["run", "--bg", "--no-parent", "--name", "herdr-ponte", "--label", "herdr.ponte=1", "node", `${appHome()}/mods/conexao/ponte/principal.ts`]);
  if (e.code !== 0) throw new Error(e.stderr.trim() || e.stdout.trim() || `hc run saiu com ${e.code}`);
}

// Todas as cores do app mais a fonte, em JSON: o que a ponte repassa à página como `tema`.
const textoTema = () => JSON.stringify({ ...theme(), fonte: Object.fromEntries(Object.entries(settings()).filter(([k]) => k.includes("font"))) });

async function gravarTema(texto) {
  const arquivo = `${appHome()}/data/conexao/tema.json`;
  const atual = await readTextFile(arquivo);
  if (atual !== texto) await writeTextFile(arquivo, texto, atual);
}

export default class Tabs extends View {
  init(_props, cx) {
    if (!checking()) cx.spawn(async (cx) => { for (;;) { if ((await nextCommand()) === "colar") await colar(cx); } });
    // Conexão (mod conexao): ao abrir o app e a cada 30 s, religa a ponte se o computador está pareado
    // (ela é um terminal sem --keep: cai junto com o herdr-core) e grava o tema para a página. Mora aqui,
    // e não no painel, porque o painel só começa quando é mostrado pela primeira vez, e a ponte precisa
    // voltar sozinha, com o app aberto, sem ninguém abrir o painel.
    if (!checking()) {
      this.religando = false;
      const religar = () => {
        if (this.religando) return;
        this.religando = true;
        religarSePareado()
          .catch((e) => console.log(`conexao: ${e?.message ?? e}`))
          .finally(() => { this.religando = false; });
      };
      religar();
      cx.timer.every(30000, religar);
      this.temaGravado = null;
      cx.timer.every(4000, () => this.gravarTema());
      this.gravarTema();
    }
    // As abas em si (clone do sheet-tabs do Herdr 0.1.20) moram em abas.js. Nascem aqui porque
    // ScrollHandle.new() não pode rodar no render.
    this.abas = new Abas();
  }

  // Grava o tema quando mudou desde a última gravação (comparação em memória: não toca no disco à toa).
  gravarTema() {
    const texto = textoTema();
    if (texto === this.temaGravado) return;
    this.temaGravado = texto;
    gravarTema(texto).catch((e) => { this.temaGravado = null; console.log(`conexao: tema: ${e?.message ?? e}`); });
  }

  render(cx) {
    return this.abas.render(cx);
  }
}
