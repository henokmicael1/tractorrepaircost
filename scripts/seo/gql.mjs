const token = process.env.CLOUDFLARE_API_TOKEN;
const script = process.argv[2]; const minutes = Number(process.argv[3] || 30);
const now = new Date(); const from = new Date(now.getTime() - minutes * 60000);
const query = `query($acc:String!,$f:WorkersInvocationsAdaptiveFilter_InputObject){viewer{accounts(filter:{accountTag:$acc}){workersInvocationsAdaptive(limit:50,filter:$f){dimensions{status} sum{requests errors subrequests} quantiles{cpuTimeP50 cpuTimeP99 wallTimeP50 wallTimeP99}}}}}`;
const res = await fetch("https://api.cloudflare.com/client/v4/graphql", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({ query, variables: { acc: "e7579b6e7e056390c77212cae0da9e29", f: { scriptName: script, datetime_geq: from.toISOString(), datetime_leq: now.toISOString() } } }) });
const j = await res.json();
if (j.errors) console.log(JSON.stringify(j.errors).slice(0, 300));
for (const r of j.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive ?? []) console.log(r.dimensions.status, JSON.stringify(r.sum), "cpu(us) p50", r.quantiles.cpuTimeP50, "p99", r.quantiles.cpuTimeP99);
