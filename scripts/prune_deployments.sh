#!/bin/bash
# Owner's rule for the soz-toxumasi Vercel project: keep the live production
# deployment and the two production deployments before it; delete older ones.
# Delete every preview whose commit is already in the live branch.
# Previews of unpublished work (waiting for the owner's approval) are kept.
#
# Needs a Vercel token for api.vercel.com (in cloud sessions the network proxy
# adds it; elsewhere export VERCEL_TOKEN). Prints the plan; pass --yes to delete.
set -euo pipefail
cd "$(dirname "$0")/.."
TEAM=jasons-projects-ec574315
PROJECT=soz-toxumasi
LIVE_HOST=sozler-aze.vercel.app
API=https://api.vercel.com
AUTH=()
[ -n "${VERCEL_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer $VERCEL_TOKEN")
get() { local sep='?'; [[ $1 == *\?* ]] && sep='&'; curl -sf "${AUTH[@]}" "$API$1${sep}slug=$TEAM"; }

git fetch -q origin "$PROJECT"
live=$(get "/v13/deployments/$LIVE_HOST" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log(JSON.parse(d).id))")
list=$(get "/v6/deployments?projectId=$PROJECT&limit=100")

plan=$(LIVE="$live" node -e "
let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{
 const all=JSON.parse(d).deployments.sort((a,b)=>b.created-a.created);
 const live=process.env.LIVE;
 const prod=all.filter(x=>x.target==='production');
 const at=prod.findIndex(x=>x.uid===live);
 if(at<0){console.error('Live deployment not in list; stopping.');process.exit(1);}
 const keep=new Set(prod.slice(0,at+3).map(x=>x.uid));
 for(const x of all){
  const label=(x.target||'preview')+' '+x.url+' '+(x.meta?.githubCommitRef||'');
  if(x.target==='production')console.log((keep.has(x.uid)?'keep ':'delete ')+x.uid+' '+label);
  else console.log('preview '+x.uid+' '+(x.meta?.githubCommitSha||'-')+' '+label);
 }
});" <<<"$list")

deletes=()
while read -r action id rest; do
  if [ "$action" = preview ]; then
    sha=${rest%% *}
    if [ "$sha" != - ] && git cat-file -e "$sha" 2>/dev/null && git merge-base --is-ancestor "$sha" "origin/$PROJECT"; then
      echo "delete $id ${rest#* } (already live)"; deletes+=("$id")
    else
      echo "keep   $id ${rest#* } (not live yet)"
    fi
  else
    echo "$action $id $rest"; [ "$action" = delete ] && deletes+=("$id")
  fi
done <<<"$plan"

[ "${1:-}" = --yes ] || { echo "Dry run: ${#deletes[@]} to delete. Run with --yes to delete them."; exit 0; }
for id in "${deletes[@]}"; do
  curl -sf -X DELETE "${AUTH[@]}" "$API/v13/deployments/$id?slug=$TEAM" >/dev/null && echo "deleted $id"
done
