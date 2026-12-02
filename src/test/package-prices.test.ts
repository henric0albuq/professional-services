import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// The page is one big imported route, so read it as text and slice it into the
// top-level <section> blocks the page is built from.
function readSections(file: string) {
  const sections: { open: string; body: string }[] = [];
  let current: { open: string; body: string } | null = null;
  for (const line of readFileSync(resolve(process.cwd(), file), "utf8").split("\n")) {
    if (!current && line.includes("<section")) {
      current = { open: line, body: line };
    } else if (current) {
      current.body += `\n${line}`;
      if (line.includes("</section>")) {
        sections.push(current);
        current = null;
      }
    }
  }
  return sections;
}

describe("Pacotes section", () => {
  const sections = readSections("src/routes/index.tsx");
  const pacotes = sections.find((s) => s.open.includes('id="pacotes"'));

  it("exists", () => {
    expect(pacotes).toBeDefined();
  });

  it("shows the hourly price of every priced package", () => {
    const body = pacotes!.body;
    expect(body).toContain("R$ 250");
    expect(body).toContain("R$ 360");
    expect(body).toContain("R$ 300");
    expect(body).toContain("R$ 500");
    expect(body).toContain("R$ 320");
  });

  it("writes every price in the R$ 000/hora format", () => {
    const priced = pacotes!.body.match(/R\$ (250|360|300|500|320)<span[^>]*>\/hora<\/span>/g) ?? [];
    expect(priced.length).toBe(5);
  });

  it("has a Consultorias Empresariais package card", () => {
    const body = pacotes!.body;
    expect(body).toContain("Consultorias Empresariais");
    expect(body).toContain("Quero uma consultoria empresarial");
    expect(body).not.toContain("Consultorias Financeiras");
  });

  it("lists Precificação among the spreadsheet package topics", () => {
    const start = pacotes!.body.indexOf("Pacote Planilhas Financeiras");
    const card = pacotes!.body.slice(start, pacotes!.body.indexOf("</article>", start));
    expect(card).toContain("Precificação");
    expect(card).toContain("Fichas técnicas");
    expect(card).toContain("Gestão de estoque - gestão lote/validades");
    expect(card).toContain("Cadastro de clientes / Fornecedores");
  });

  it("has no comparison section anywhere on the page", () => {
    expect(sections.some((s) => s.body.includes(">Comparação<"))).toBe(false);
    expect(sections.some((s) => s.body.includes("Serviço individual, dois serviços"))).toBe(false);
  });
});
