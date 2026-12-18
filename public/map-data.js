/* OSM boundary geometry, ODbL: https://www.openstreetmap.org/copyright */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.CityBoundaries=api})(typeof globalThis==="object"?globalThis:this,function(){
  const names=["Centrum","Drzetowo-Grabowo","Łękno","Międzyodrze-Wyspa Pucka","Niebuszewo-Bolinko","Nowe Miasto","Stare Miasto","Śródmieście-Północ","Śródmieście-Zachód","Turzyn","Arkońskie-Niemierzyn","Głębokie-Pilchowo","Gumieńce","Krzekowo-Bezrzecze","Osów","Pogodno","Pomorzany","Świerczewo","Zawadzkiego-Klonowica","Bukowe-Klęskowo","Dąbie","Kijewo","Majowe","Płonia-Śmierdnica-Jezierzyce","Podjuchy","Słoneczne","Wielgowo-Sławociesze-Zdunowo","Załom-Kasztanowe","Zdroje","Żydowce-Klucz","Bukowo","Golęcino-Gocław","Niebuszewo","Skolwin","Stołczyn","Warszewo","Żelechowa"];
  const key=s=>String(s||"").toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/^osiedle\s+/,"").replace(/[^a-z0-9]/g,"");
  const aliases={"zalomkasztanowo":"zalomkasztanowe","wielgowoslawociesze":"wielgowoslawocieszezdunowo","srodmiesciecentrum":"centrum"};
  const norm=s=>aliases[key(s)]||key(s);
  const known=new Map(names.map(n=>[key(n),n]));
  const query= '[out:json][timeout:25];rel(2873415);map_to_area->.city;(rel(2873415);rel(area.city)["boundary"="administrative"]["admin_level"~"^(9|10|11)$"];);out geom;';
  const ends=(a,b)=>a&&b&&Math.abs(a[0]-b[0])<0.0000001&&Math.abs(a[1]-b[1])<0.0000001;
  function rings(parts){const pending=parts.filter(p=>p.length>1).map(p=>p.slice());const result=[];
    while(pending.length){let ring=pending.shift(),merged=true;
      while(!ends(ring[0],ring[ring.length-1])&&merged){merged=false;
        for(let i=0;i<pending.length;i++){let p=pending[i],last=ring[ring.length-1];if(ends(last,p[0])){ring=ring.concat(p.slice(1));}else if(ends(last,p[p.length-1])){ring=ring.concat(p.slice(0,-1).reverse());}else continue;pending.splice(i,1);merged=true;break;}
      }if(ring.length>3&&ends(ring[0],ring[ring.length-1]))result.push(ring);
    }return result;
  }
  function parse(raw){
    const features=new Map();let city=null;
    for(const el of raw?.elements||[]){if(el.type!=="relation")continue;let name=known.get(norm(el.tags?.name))||known.get(norm(el.tags?.["name:pl"]));if(el.id!==2873415&&!name)continue;
      const ways=(el.members||[]).filter(m=>m.type==="way"&&m.geometry?.length>1);
      const points=m=>m.geometry.map(p=>[p.lon,p.lat]).filter(p=>p.every(Number.isFinite));
      const outer=rings(ways.filter(m=>m.role==="outer"||!m.role).map(points));
      const inner=rings(ways.filter(m=>m.role==="inner").map(points));
      if(!outer.length)continue;
      const feature={id:el.id,name:name||"Szczecin",outer,inner};
      if(el.id===2873415)city=feature;else if(!features.has(key(name)))features.set(key(name),feature);
    }
    const result={source:"OpenStreetMap",updatedAt:raw.osm3s?.timestamp_osm_base||new Date().toISOString(),city,features:[...features.values()]};
    if(result.features.length<20)throw Error("Niepełne dane o granicach osiedli ("+result.features.length+").");
    return result;
  }
  return {query,parse,key:norm,rings,names}
});
