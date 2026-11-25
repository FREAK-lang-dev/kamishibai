"""Bake tools/kamishibai.js into src/client.fk as a FREAK word.

Run after editing the client:  python3 tools/gen_client.py
"""
import pathlib

here = pathlib.Path(__file__).resolve().parent
js = (here / "kamishibai.js").read_text(encoding="utf-8")


def fk(line: str) -> str:
    out = line.replace("\\", "\\\\").replace('"', '\\"').replace("{", "\\{").replace("}", "\\}")
    return out


lines = js.rstrip("\n").split("\n")
body = []
for line in lines:
    body.append('    word_builder::append(out, "' + fk(line) + '\\n")')

src = """-- kamishibai::client: the browser half, baked from tools/kamishibai.js by
-- tools/gen_client.py. Don't edit by hand.

task ks_client_js() -> word {
    pilot out = word_builder::with_capacity(%d)
%s
    give back word_builder::finish(out)
}
""" % (len(js) + 64, "\n".join(body))

(here.parent / "src" / "client.fk").write_text(src, encoding="utf-8")
print("src/client.fk: %d lines of js" % len(lines))
