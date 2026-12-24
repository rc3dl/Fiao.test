// Reúne los textos de la interfaz que pasan por t(...) leyendo el código con el analizador de TypeScript.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const SRC = fileURLToPath(new URL("../../src", import.meta.url));

async function sourceFiles(dir = SRC) {
  const items = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(items.map((item) => (item.isDirectory() ? sourceFiles(join(dir, item.name)) : [join(dir, item.name)])));
  return nested.flat().filter((file) => /\.jsx?$/.test(file));
}

// Textos posibles de una expresión: "a", x ? "a" : "b", a || "b"...
function literals(node) {
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isParenthesizedExpression(node)) return literals(node.expression);
  if (ts.isConditionalExpression(node)) return [...literals(node.whenTrue), ...literals(node.whenFalse)];
  if (ts.isBinaryExpression(node) && /^(\|\||&&|\?\?)$/.test(node.operatorToken.getText())) return [...literals(node.left), ...literals(node.right)];
  return [];
}

// { texts: Map(texto -> archivo), dynamic: ["archivo: t(`...${x}`)"], sentences: Map(frase completa -> archivo) }
export async function collectTexts() {
  const texts = new Map();
  const dynamic = [];
  const sentences = new Map();
  for (const file of await sourceFiles()) {
    const name = file.slice(SRC.length + 1).replaceAll("\\", "/");
    const source = ts.createSourceFile(file, await readFile(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
    const visit = (node) => {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "t" && node.arguments[0]) {
        for (const text of literals(node.arguments[0])) texts.set(text, name);
        if (ts.isTemplateExpression(node.arguments[0])) dynamic.push(`${name}: ${node.getText().slice(0, 90)}`);
      }
      if (ts.isStringLiteralLike(node) && /^[A-Z][^<>]* [^<>]*[.!?…]$/.test(node.text)) sentences.set(node.text, name);
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return { texts, dynamic, sentences };
}
