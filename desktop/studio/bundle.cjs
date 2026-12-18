const fs = require("fs"),
  React = require("react"),
  icons = require("lucide-react"),
  render = require("react-dom/server").renderToStaticMarkup;
let js = require("esbuild").buildSync({
  entryPoints: ["desktop/studio/editor.js"],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
}).outputFiles[0].text;
let html = fs
  .readFileSync("desktop/studio/editor.html", "utf8")
  .replace(/:([A-Z][a-zA-Z0-9]+):/g, (_, key) =>
    render(React.createElement(icons[key])),
  )
  .replace("/*bundle*/", () => js.replace(/<\/script/gi, "<\\/script"));
fs.writeFileSync(process.argv[2], html);
