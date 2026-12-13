const $ = (id) => document.getElementById(id);
const screens = { welcome: $("welcome"), game: $("game"), ending: $("ending") };
let levelIndex = 0;
let found = new Set();
let inventory = [];
let hintUsed = false;
let currentPuzzle = null;

const levels = [
  {
    title: "Ruang Potensi Diri",
    description: "Temukan petunjuk untuk mengenali hal baik dalam dirimu.",
    mission: "Kenali kelebihanmu",
    missionText: "Periksa benda-benda di ruangan. Temukan dua kartu petunjuk, lalu pecahkan kode untuk memperoleh kunci.",
    clues: ["mirror", "plant"],
    hint: "Coba periksa cermin dan tanaman. Keduanya menyimpan pesan tentang mengenali diri dan bertumbuh.",
    objects: {
      mirror: {icon:"🪞", title:"Cermin Potensi", text:"Di cermin tertulis: “Setiap orang memiliki kekuatan yang berbeda.” Kamu menemukan kartu dengan simbol ⭐.", item:"Kartu Bintang", clue:true},
      plant: {icon:"🪴", title:"Tanaman Bertumbuh", text:"Tanaman ini mengingatkanmu bahwa kemampuan bisa berkembang melalui latihan. Di pot ada angka 2.", item:"Angka 2", clue:true},
      desk: {icon:"🗃️", title:"Laci Meja", text:"Laci terkunci. Ada teka-teki kecil: “Aku bukan sesuatu yang harus sama dengan orang lain. Aku adalah hal baik yang ada pada dirimu.”", puzzle:"strength"},
      door: {icon:"🚪", title:"Pintu Level 1", text:"Pintu membutuhkan kunci dari teka-teki di ruangan ini.", locked:true}
    }
  },
  {
    title: "Ruang Keberanian",
    description: "Hadapi situasi yang membutuhkan keberanian untuk mencoba.",
    mission: "Berani mengambil langkah",
    missionText: "Cari dua petunjuk di ruangan. Setelah itu, bantu tokoh memilih langkah yang sehat saat merasa gugup.",
    clues: ["window", "book"],
    hint: "Lihat jendela dan tumpukan buku. Petunjuknya berkaitan dengan mencoba dan mempersiapkan diri.",
    objects: {
      window: {icon:"🪟", title:"Jendela Kesempatan", text:"Di jendela ada pesan: “Berani bukan berarti tidak takut. Berani berarti tetap mencoba dengan persiapan.” Kamu menemukan simbol 🌈.", item:"Kartu Pelangi", clue:true},
      book: {icon:"📚", title:"Buku Persiapan", text:"Di dalam buku tertulis: “Latihan dan persiapan dapat membuat kita lebih siap menghadapi tantangan.” Kamu menemukan angka 3.", item:"Angka 3", clue:true},
      desk: {icon:"📝", title:"Catatan Presentasi", text:"Seorang siswa gugup saat akan presentasi. Apa langkah yang bisa membantunya?", puzzle:"courage"},
      door: {icon:"🚪", title:"Pintu Level 2", text:"Pintu terkunci. Selesaikan tantangan keberanian untuk membukanya.", locked:true}
    }
  },
  {
    title: "Ruang Penerimaan Diri",
    description: "Belajar menerima kekurangan dan menghargai proses diri.",
    mission: "Terima dirimu, hargai prosesmu",
    missionText: "Temukan dua potongan pesan. Susun pemahaman yang tepat untuk membuka pintu terakhir.",
    clues: ["photo", "heart"],
    hint: "Periksa bingkai foto dan kotak hati. Pesannya tentang keunikan dan berbicara baik kepada diri sendiri.",
    objects: {
      photo: {icon:"🖼️", title:"Bingkai Keunikan", text:"Pesan di balik foto: “Kamu tidak perlu menjadi orang lain untuk berharga.” Kamu menemukan potongan kata: AKU.", item:"Potongan: AKU", clue:true},
      heart: {icon:"💜", title:"Kotak Hati", text:"Di dalam kotak tertulis: “Aku boleh belajar, melakukan kesalahan, dan mencoba lagi.” Kamu menemukan potongan kata: BERHARGA.", item:"Potongan: BERHARGA", clue:true},
      desk: {icon:"🧩", title:"Puzzle Pesan Diri", text:"Susun pesan dari dua potongan yang kamu temukan. Apa pesan lengkapnya?", puzzle:"acceptance"},
      door: {icon:"🚪", title:"Pintu Terakhir", text:"Pintu terakhir menunggu pesan yang kamu susun.", locked:true}
    }
  }
];

function showScreen(name){
  Object.values(screens).forEach(s=>s.classList.add("hidden"));
  screens[name].classList.remove("hidden");
  window.scrollTo({top:0,behavior:"smooth"});
}
function startGame(){ levelIndex=0; loadLevel(); showScreen("game"); }
function ensureHotspotFixStyles(){
  if(document.getElementById("hotspot-position-fix")) return;
  const style = document.createElement("style");
  style.id = "hotspot-position-fix";
  style.textContent = `
    #roomArt { position: relative; }
    #roomArt .hotspot { position: absolute; z-index: 5; }
    #roomArt .photo { left: 11%; top: 27%; }
    #roomArt .heart { left: 7%; top: 59%; }
    #roomArt.level-two-layout .window { left: 12%; top: 8%; }
    #roomArt.level-two-layout .book { left: 42%; top: 51%; }
    #roomArt.level-two-layout .desk { left: 61%; top: 53%; }
    #roomArt.level-two-layout .door { right: 7%; top: 24%; }
  `;
  document.head.appendChild(style);
}

function loadLevel(){
  ensureHotspotFixStyles();
  found = new Set(); inventory = []; hintUsed = false; currentPuzzle = null;
  const l = levels[levelIndex];
  $("levelKicker").textContent = `LEVEL ${levelIndex+1} DARI 3`;
  $("levelTitle").textContent = l.title;
  $("levelDescription").textContent = l.description;
  $("missionTitle").textContent = l.mission;
  $("missionText").textContent = l.missionText;
  $("hintText").textContent = "Coba klik benda-benda yang ada di ruangan.";
  $("clueCount").textContent = `0 / ${l.clues.length}`;
  $("progressText").textContent = `${levelIndex+1} / 3`;
  $("progressBar").style.width = `${((levelIndex+1)/3)*100}%`;
  renderInventory();
  const room = $("roomArt");
  const sets = [
    [["mirror","🪞","Cermin"],["plant","🪴","Tanaman"],["desk","🗃️","Meja"],["door","🚪","Pintu"]],
    [["window","🪟","Jendela"],["book","📚","Buku"],["desk","📝","Catatan"],["door","🚪","Pintu"]],
    [["photo","🖼️","Bingkai"],["heart","💜","Kotak hati"],["desk","🧩","Puzzle"],["door","🚪","Pintu"]]
  ];
  room.innerHTML = sets[levelIndex].map(([id,icon,label])=>`<button class="hotspot ${id}" data-object="${id}" aria-label="Periksa ${label}"><span>${icon}</span><small>${label}</small></button>`).join("") + '<div class="rug"></div>';
  room.classList.toggle("level-two-layout", levelIndex === 1);
  // Restore room decoration elements removed with room objects.
  const roomContainer = $("room");
  if(!roomContainer.querySelector(".room-window")) {
    const win=document.createElement("div"); win.className="room-window"; win.innerHTML="<span>☀</span><i></i>"; roomContainer.prepend(win);
  }
  if(!roomContainer.querySelector(".wall-shelf")) {
    const shelf=document.createElement("div"); shelf.className="wall-shelf"; shelf.innerHTML="<span>📚</span><span>🌱</span>"; roomContainer.prepend(shelf);
  }
  $("roomArt").querySelectorAll(".hotspot").forEach(btn=>btn.addEventListener("click",()=>inspect(btn.dataset.object)));
}
function renderInventory(){
  $("inventory").innerHTML = inventory.length ? inventory.map(x=>`<span class="inventory-item">${x}</span>`).join("") : '<span class="inventory-empty">Belum ada benda.</span>';
}
function inspect(id){
  const obj = levels[levelIndex].objects[id];
  if(!obj) return;
  if(obj.clue && found.has(id)){ openModal(obj.icon,obj.title,"Kamu sudah menemukan petunjuk dari benda ini. Coba periksa benda lain atau selesaikan teka-teki di meja.",[{label:"Mengerti",action:closeModal}]); return; }
  if(obj.clue){
    found.add(id); inventory.push(obj.item); renderInventory();
    $("clueCount").textContent = `${found.size} / ${levels[levelIndex].clues.length}`;
    openModal(obj.icon,obj.title,obj.text,[{label:"Simpan petunjuk",action:closeModal,primary:true}]);
    return;
  }
  if(obj.puzzle){ openPuzzle(obj.puzzle); return; }
  if(obj.locked){
    openModal("🔒",obj.title,`Pintu masih terkunci. Kamu sudah menemukan ${found.size} dari ${levels[levelIndex].clues.length} petunjuk.`,[{label:"Lanjut mencari",action:closeModal,primary:true}]);
    return;
  }
  openModal(obj.icon,obj.title,obj.text,[{label:"Tutup",action:closeModal,primary:true}]);
}
function openModal(icon,title,body,actions=[]){
  $("modalIcon").textContent=icon; $("modalTitle").textContent=title; $("modalBody").innerHTML=body;
  $("modalEyebrow").textContent="CONFIDENCE MISSION";
  const area=$("modalActions"); area.innerHTML="";
  actions.forEach(a=>{const b=document.createElement("button");b.textContent=a.label;b.className=a.primary?"primary-btn":"secondary-btn";b.onclick=a.action;area.appendChild(b);});
  $("modalBackdrop").classList.remove("hidden");
}
function closeModal(){ $("modalBackdrop").classList.add("hidden"); }
function openPuzzle(type){
  const l=levels[levelIndex];
  if(found.size < l.clues.length){
    openModal("🔎","Petunjuk belum lengkap",`Kamu baru menemukan ${found.size} dari ${l.clues.length} petunjuk. Jelajahi ruangan terlebih dahulu, ya.`,[{label:"Cari lagi",action:closeModal,primary:true}]); return;
  }
  if(type==="strength"){
    puzzleChoices("🧠","Teka-teki Potensi","Hal baik atau kemampuan yang ada pada dirimu disebut…",[
      ["A. Kelebihan diri",true,"Tepat! Mengenali kelebihan membantu kita memahami potensi diri."],
      ["B. Kekurangan orang lain",false,"Coba pikirkan hal baik yang berasal dari dirimu sendiri."],
      ["C. Perbandingan diri",false,"Potensi diri bukan ditentukan dengan membandingkan diri dengan orang lain."]
    ]);
  } else if(type==="courage"){
    puzzleChoices("🎤","Tantangan Keberanian","Kamu gugup saat akan presentasi. Langkah yang paling membantu adalah…",[
      ["A. Tidak masuk kelas",false,"Menghindar terus-menerus tidak memberi kesempatan untuk belajar."],
      ["B. Berlatih, menyiapkan materi, lalu mencoba",true,"Betul! Persiapan dan latihan bisa membantu kita lebih siap."],
      ["C. Menganggap diri pasti gagal",false,"Pikiran negatif bukan kepastian. Kamu bisa mempersiapkan diri."]
    ]);
  } else {
    puzzleChoices("💜","Puzzle Pesan Diri","Lengkapi pesan dari dua potongan yang kamu temukan: “Aku ____.”",[
      ["A. harus sempurna",false,"Kita tidak harus sempurna untuk memiliki nilai."],
      ["B. berharga",true,"Benar! Setiap orang berharga dan layak menghargai dirinya."],
      ["C. sama dengan semua orang",false,"Setiap orang unik. Kamu tidak perlu menjadi sama dengan orang lain."]
    ]);
  }
}
function puzzleChoices(icon,title,question,choices){
  $("modalIcon").textContent=icon;$("modalTitle").textContent=title;$("modalEyebrow").textContent="SELESAIKAN TANTANGAN";
  $("modalBody").innerHTML=`<p>${question}</p><div class="choice-list" style="display:grid;gap:9px;margin-top:15px">${choices.map((c,i)=>`<button class="choice-btn" data-choice="${i}">${c[0]}</button>`).join("")}</div><p id="choiceFeedback" aria-live="polite" style="margin-top:12px"></p>`;
  $("modalActions").innerHTML="";
  $("modalBackdrop").classList.remove("hidden");
  document.querySelectorAll("[data-choice]").forEach(btn=>btn.addEventListener("click",()=>{
    const c=choices[Number(btn.dataset.choice)];
    document.querySelectorAll("[data-choice]").forEach(b=>b.disabled=true);
    btn.classList.add(c[1]?"correct":"wrong");
    $("choiceFeedback").textContent=c[2];
    const action=document.createElement("button");
    action.className=c[1]?"primary-btn":"secondary-btn";
    action.textContent=c[1]?(levelIndex===2?"Selesaikan permainan":"Buka pintu"):"Coba lagi";
    action.onclick=()=>{closeModal();if(c[1]) completeLevel();};
    $("modalActions").appendChild(action);
    if(!c[1]){const retry=document.createElement("button");retry.className="secondary-btn";retry.textContent="Pilih jawaban lain";retry.onclick=()=>puzzleChoices(icon,title,question,choices);$("modalActions").appendChild(retry);}
  }));
}
function completeLevel(){
  if(levelIndex<2){
    openModal("🔑","Pintu berhasil dibuka!",`Hebat! Kamu menyelesaikan ${levels[levelIndex].title}. Ingat, ${levelIndex===0?"mengenali kelebihan diri adalah langkah awal untuk bertumbuh.":"keberanian dapat dilatih sedikit demi sedikit."}`,[{label:"Masuk ke level berikutnya →",action:()=>{closeModal();levelIndex++;loadLevel();},primary:true}]);
  } else {
    showScreen("ending");
  }
}
function showHint(){
  if(hintUsed){toast("Petunjuk sudah ditampilkan. Coba eksplorasi ruangan!");return;}
  hintUsed=true;$("hintText").textContent=levels[levelIndex].hint;toast("Petunjuk baru sudah muncul di panel kanan.");
}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600);}
$("startBtn").addEventListener("click",startGame);
$("restartBtn").addEventListener("click",startGame);
$("homeBtn").addEventListener("click",e=>{e.preventDefault();showScreen("welcome");});
$("hintBtn").addEventListener("click",showHint);
$("howBtn").addEventListener("click",()=>openModal("🎮","Cara bermain","<ol><li>Klik benda-benda di dalam ruangan untuk memeriksanya.</li><li>Kumpulkan dua petunjuk di setiap level.</li><li>Setelah petunjuk lengkap, klik meja atau puzzle untuk menyelesaikan tantangan.</li><li>Jawaban benar akan membuka pintu menuju level berikutnya.</li></ol><p>Game ini adalah media refleksi. Tidak ada hukuman untuk jawaban yang keliru.</p>",[{label:"Siap bermain!",action:closeModal,primary:true}]));
$("modalClose").addEventListener("click",closeModal);
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeModal();});
