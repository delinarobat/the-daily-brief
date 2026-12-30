import { ImageResponse } from "@vercel/og";
import React from "react";

const h = React.createElement;
const navy = "#14263f";
const ink = "#1d2430";
const paper = "#f4eddf";
const line = "#9c927f";

async function font(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Could not load newspaper font: " + r.status);
  return Buffer.from(await r.arrayBuffer());
}

const vocab = [
  ["durable", "بادوام", "Un matériau durable."],
  ["urbanisme", "شهرسازی", "L’urbanisme moderne."],
  ["innovation", "نوآوری", "Une innovation utile."],
  ["qualité", "کیفیت", "Une bonne qualité."],
  ["construction", "ساخت‌وساز", "La construction avance."],
  ["mobilité", "حمل‌ونقل", "La mobilité urbaine."],
  ["énergie", "انرژی", "Une énergie propre."],
  ["environnement", "محیط‌زیست", "Protéger l’environnement."],
  ["avenir", "آینده", "Un avenir meilleur."],
  ["bâtiment", "ساختمان", "Ce bâtiment est moderne."]
];

function sectionTitle(title, kicker) {
  return h("div", { style: { display:"flex", flexDirection:"row", alignItems:"center", justifyContent:"space-between", background:navy, color:"#fff", padding:"10px 14px", borderBottom:"3px solid #b59b70" } },
    h("div", { style:{fontSize:23,fontWeight:700} }, title),
    kicker ? h("div", {style:{fontSize:13,color:"#e8d9b9"}}, kicker) : null
  );
}

function panel(title, kicker, body) {
  return h("div", {style:{display:"flex",flexDirection:"column",border:"1.5px solid "+line,background:"#f8f2e7"}},
    sectionTitle(title,kicker),
    h("div",{style:{display:"flex",flexDirection:"column",padding:"13px 15px",gap:8}},body)
  );
}

export async function createNewspaperImage(data) {
  const [arabicFont, serifFont] = await Promise.all([
    font("https://raw.githubusercontent.com/google/fonts/main/ofl/notonaskharabic/NotoNaskhArabic%5Bwght%5D.ttf"),
    font("https://raw.githubusercontent.com/google/fonts/main/ofl/playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf")
  ]);

  const words = vocab.map((v,i) => h("div",{key:i,style:{display:"flex",flexDirection:"row",alignItems:"center",borderBottom:"1px dotted #b8ad9b",padding:"3px 0",fontSize:16}},
    h("div",{style:{width:24,color:navy,fontWeight:700}},String(i+1).padStart(2,"0")),
    h("div",{style:{width:115,fontWeight:700}},v[0]),
    h("div",{style:{width:100,fontFamily:"Arabic",textAlign:"right",direction:"rtl"}},v[1]),
    h("div",{style:{flex:1,fontStyle:"italic",fontSize:14}},v[2])
  ));

  const reading = h("div",{style:{display:"flex",flexDirection:"column",gap:8}},
    h("div",{style:{fontSize:26,fontWeight:700,fontStyle:"italic",fontFamily:"Serif"}}, "Le Petit Prince — Lecture du jour"),
    h("div",{style:{fontSize:18,lineHeight:1.45}},
      "Le petit voyageur découvre peu à peu que les choses les plus précieuses ne se voient pas toujours. En rencontrant ceux qui habitent les petites planètes, il comprend que l’importance d’une personne ne dépend ni de son pouvoir ni de sa richesse, mais de l’attention qu’elle donne aux autres."
    ),
    h("div",{style:{fontSize:17,lineHeight:1.4,color:"#4a4a48"}},
      "The little traveller gradually discovers that the most precious things are not always visible. As he meets the inhabitants of the tiny planets, he begins to understand that a person’s worth is not measured by power or wealth, but by the care they show to others."
    ),
    h("div",{style:{marginTop:5,padding:"8px 10px",background:"#e9dfcc",borderLeft:"4px solid #ad8e5c",fontSize:16}},
      h("b",null,"À retenir / Key idea: "),
      "Attention, friendship and responsibility give meaning to our relationships."
    )
  );

  const weather = data.weatherIncluded
    ? data.weather.description + " · " + data.weather.min + "°C / " + data.weather.max + "°C"
    : "اطلاعات هواشناسی فعلاً در دسترس نیست";
  const gym = data.gymText;

  const content = h("div",{style:{width:"1200px",height:"1600px",display:"flex",flexDirection:"column",padding:"38px",background:paper,color:ink,fontFamily:"Serif",gap:15}},
    h("div",{style:{display:"flex",flexDirection:"row",justifyContent:"space-between",alignItems:"flex-end",borderTop:"5px solid "+navy,borderBottom:"2px solid "+navy,padding:"12px 0 14px"}},
      h("div",{style:{display:"flex",flexDirection:"column",gap:2}},
        h("div",{style:{fontSize:62,fontWeight:700,letterSpacing:-2,color:navy}}, "THE DAILY BRIEF"),
        h("div",{style:{fontSize:17,fontStyle:"italic",letterSpacing:1}}, "LEARN · PLAN · BUILD A BETTER TOMORROW")
      ),
      h("div",{style:{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:5,fontSize:18}},
        h("div",null,data.gregorian),
        h("div",{style:{fontFamily:"Arabic",fontSize:20}},data.persian+" · "+data.weekday),
        h("div",{style:{fontSize:17,fontWeight:700}}, "TEHRAN WEATHER"),
        h("div",null,weather)
      )
    ),
    h("div",{style:{display:"flex",flexDirection:"row",gap:15,flex:1}},
      h("div",{style:{display:"flex",flexDirection:"column",width:"49%",gap:15}},
        panel("FRENCH DAILY 10","A2",h("div",{style:{display:"flex",flexDirection:"column",gap:1}},...words)),
        panel("BIM & CONSTRUCTION INTELLIGENCE",null,h("div",{style:{display:"flex",flexDirection:"column",gap:8}},
          h("div",{style:{fontSize:24,fontWeight:700}},"From 3D Model to 4D Planning"),
          h("div",{style:{fontSize:18,lineHeight:1.4}},"A 4D BIM workflow links model elements to schedule activities. It helps teams visualize construction sequence, identify spatial or timing conflicts, and communicate the plan more clearly."),
          h("div",{style:{fontSize:16,fontWeight:700,color:navy}},"TODAY’S BIM NOTE · Construction Management")
        ))
      ),
      h("div",{style:{display:"flex",flexDirection:"column",width:"51%",gap:15}},
        panel("OUR READING CLUB","MONTH 01 · FRENCH + ENGLISH",reading),
        panel("A LITTLE MORE KNOWLEDGE",null,h("div",{style:{display:"flex",flexDirection:"column",gap:7}},
          h("div",{style:{fontSize:23,fontWeight:700}},"What makes a city smart?"),
          h("div",{style:{fontSize:18,lineHeight:1.4}},"A smart city uses data and digital services to improve mobility, energy use, public services and the quality of urban life. Technology matters most when it solves real problems for residents.")
        ))
      )
    ),
    h("div",{style:{display:"flex",flexDirection:"row",gap:15}},
      panel("TODAY’S PLAN",null,h("div",{style:{display:"flex",flexDirection:"column",gap:6,fontSize:17}},
        h("div",null,"□ Review your top priority"),
        h("div",null,"□ 10 minutes of French"),
        h("div",null,"□ Continue one BIM / project task"),
        h("div",null,"□ "+gym)
      )),
      panel("THOUGHT OF THE DAY",null,h("div",{style:{display:"flex",flexDirection:"column",justifyContent:"center",minHeight:120,fontSize:24,fontStyle:"italic",textAlign:"center}},
        "“Great things are done by a series of small things brought together.”",
        h("div",{style:{fontSize:14,marginTop:8,fontStyle:"normal"}},"— Vincent van Gogh")
      ))
    ),
    h("div",{style:{display:"flex",flexDirection:"row",justifyContent:"space-between",borderTop:"3px double "+navy,paddingTop:9,fontSize:15}},
      h("div",null,"THE DAILY BRIEF · YOUR DAILY EDITION"),
      h("div",null,"LEARN · PLAN · BUILD")
    )
  );

  return new ImageResponse(content, {
    width:1200,
    height:1600,
    fonts:[
      {name:"Arabic",data:arabicFont,weight:400,style:"normal"},
      {name:"Serif",data:serifFont,weight:700,style:"normal"}
    ]
  });
}
