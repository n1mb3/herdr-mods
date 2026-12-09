// O que os nossos clones somam ao sheet-side: o nome e a cor de cada máquina e o diálogo Novo space.
// As chaves shared são as que os clones spaces-icones e agents-icones usavam, então nomes e cores já dados continuam.
import { openOverlay, shared, window } from "herdr";

// Nome exibido de cada máquina (o hc só aceita minúsculas): a remota com inicial maiúscula, este
// computador pelo sistema. Um nome dado à mão (clique no nome no cabeçalho da máquina) fica em
// shared "machine.names", com "" para este computador.
const PLATFORM = { windows: "Windows", macos: "Mac", linux: "Linux" };
export const nome = (m) => (shared("machine.names") ?? {})[m ?? ""] || (m ? m[0].toUpperCase() + m.slice(1) : PLATFORM[window()?.platform] ?? "This computer");

// A cor dos agentes de cada máquina remota, em shared "machine.colors": um nome de cor do tema,
// "off" para nenhuma; sem escolha, ansi5. O quadradinho no cabeçalho da máquina troca na ordem abaixo.
const MARK = { ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def", ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a" };
export const MACHINE_COLORS = ["ansi5", "ansi4", "ansi6", "ansi3", "ansi2", "ansi1", "off"];
export const machineColor = (m) => (shared("machine.colors") ?? {})[m] ?? MACHINE_COLORS[0];
export const machineTint = (t, m) => {
  if (!m) return null;
  const c = machineColor(m);
  return c === "off" ? null : c.startsWith("#") ? c : (MARK[c] ?? t[c]);
};

// Diálogo Novo space do mod conversas; maquina ("" para este computador) já vem escolhida nele.
export const novoSpace = (maquina) => openOverlay({ mod: "conversas", kind: "dialog", width: 720, height: 620, props: { novo: true, ...(maquina === undefined ? {} : { maquina }) } });
