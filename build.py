import pathlib, sys
src = pathlib.Path(__file__).parent / "src"
css = (src / "style.css").read_text(encoding='utf8')
js = "\n".join((src / f).read_text(encoding='utf8') for f in ["engine.js", "levels-a.js", "levels-b.js", "levels-c.js", "devtools.js", "coach.js", "main.js"])
js = js.replace("</script", "<\\/script").replace("<!--", "<\\!--")
html = (src / "template.html").read_text(encoding='utf8').replace("/*CSS*/", css).replace("/*JS*/", js)
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else src.parent / "index.html")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding='utf8', newline='\n')
print(out, len(html))
