// Only the authenticated API route imports this module. Keep these assets out
// of public/ and client components so unauthenticated responses omit the lab.
import assets from "./assets.json";

export function buildFeedbackLabDocument(userId: string): string {
  const navigation = [
    "document.addEventListener('click',e=>{",
    " const link=e.target.closest('a[href^=\"#\"]');if(!link)return;",
    " const target=link.getAttribute('href').slice(1);",
    " if(target==='main'){e.preventDefault();$('#main').focus();return;}",
    " if(!LAB.sections.includes(target))return;",
    " e.preventDefault();section=target;$('.sidebar').classList.remove('open');",
    " $('#mobile-menu').setAttribute('aria-expanded','false');render();",
    " window.scrollTo(0,0);$('#main').focus({preventScroll:true});",
    "},true);",
    "render();persist();",
    "})();",
  ].join("\n");
  const app = assets.app.replace(
    "const KEY='orovi.feedback-lab.v1';",
    "const KEY=" + JSON.stringify("orovi.feedback-lab.v1:" + userId) + ";",
  ).replace("render();persist();\n})();", navigation);
  const inline = (script: string) => script.replace(/<\/script/gi, "<\\/script");
  return assets.html
    .replace('<link rel="icon" href="/favicon.svg" type="image/svg+xml">', "")
    .replace('<link rel="stylesheet" href="/style.css">', () => "<style>" + assets.css + "</style>")
    .replace('<script defer src="/data.js"></script><script defer src="/app.js"></script>', "")
    .replace('href="https://orovi-beta.vercel.app" target="_blank" rel="noopener noreferrer"', 'href="/dashboard" target="_top"')
    .replace("Open Orovi beta <span>↗</span>", "Back to Orovi <span>↗</span>")
    .replace("</body>", () => "<script>" + inline(assets.data) + "</script><script>" + inline(app) + "</script></body>");
}
