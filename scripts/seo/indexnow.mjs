// Submit every sitemap URL to IndexNow (Bing, Yandex, Seznam, Naver). Usage: node scripts/seo/indexnow.mjs
// The key file is public/<key>.txt and is served from the site root (it is not a secret).
const host = "tractorrepaircost.com";
const key = "4d10a96fc02c9aaf3c730e583c838cdb";
const xml = await (await fetch("https://" + host + "/sitemap.xml")).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: "https://" + host + "/" + key + ".txt", urlList }),
});
console.log(urlList.length + " urls, HTTP " + res.status + " (200 or 202 means accepted)");
