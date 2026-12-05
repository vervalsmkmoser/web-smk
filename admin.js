import {createClient} from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import {SUPABASE_URL,SUPABASE_ANON_KEY,supabaseConfigured} from "./supabase-config.js";
const $=id=>document.getElementById(id);
const db=supabaseConfigured?createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const modules=[
 ["history","Sejarah Sekolah"],["structure","Struktur Organisasi"],["accreditation","Akreditasi"],["programs","Program Keahlian"],["staff","Guru & Tenaga Kependidikan"],["facilities","Fasilitas Sekolah"],["news","Berita"],["announcements","Pengumuman"],["events","Agenda & Kalender"],["achievements","Prestasi Siswa"],["extracurriculars","Ekstrakurikuler & OSIS"],["student_affairs","Kesiswaan, Tata Tertib & OSIS"],["gallery","Galeri Foto"],["downloads","Dokumen & Unduhan"],["internships","Informasi PKL"],["careers","BKK & Lowongan Kerja"]
];
let user=null,activeModule="programs",editing=null,currentRole="editor",allItems=[],recoveryMode=location.hash.includes("type=recovery"),enteringUserId=null;
const say=(m,login=false)=>{const el=$(login?"loginStatus":"globalStatus");if(el){el.textContent=m;el.classList.remove("hidden")}};
const errText=e=>e?.message||String(e||"Terjadi kesalahan");
function escape(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function field(id,value){if($(id))$(id).value=value??""}
function newForm(){editing=null;$("contentForm").reset();$("itemId").value="";$("itemStatus").value="draft";field("itemSort",0);if($("mediaPreview"))$("mediaPreview").textContent="Belum ada media baru dipilih.";refreshInspector()}
function renderNav(){
 const nav=$("moduleNav");nav.replaceChildren();
 const add=(label,action,active=false)=>{const b=document.createElement("button");b.textContent=label;b.className=active?"active":"";if(label.includes("Beranda & Unggulan"))b.classList.add("home-nav");b.onclick=action;nav.append(b)};
 if(["super_admin","admin"].includes(currentRole))add("⚙ Profil & Identitas Sekolah",()=>showPanel("settings"),false);
 if(["super_admin","admin","editor"].includes(currentRole))add("⌂ Beranda & Unggulan",()=>showPanel("home"),false);
 modules.forEach(([key,label])=>add("▦ "+label,()=>selectModule(key),key===activeModule));
 if(currentRole==="super_admin")add("♙ Manajemen Akun",()=>showPanel("accounts"),false);
 add("✉ Pesan & Pengaduan",()=>showPanel("messages"),false);
}
function showPanel(which){$("editorPanel").classList.toggle("hidden",which!=="editor");$("settingsPanel").classList.toggle("hidden",which!=="settings");$("homePanel").classList.toggle("hidden",which!=="home");$("messagesPanel").classList.toggle("hidden",which!=="messages");$("accountsPanel").classList.toggle("hidden",which!=="accounts");document.querySelectorAll("#moduleNav button").forEach(b=>b.classList.remove("active"));if(which==="settings")document.querySelector("#moduleNav button")?.classList.add("active");if(which==="home")document.querySelector("#moduleNav button.home-nav")?.classList.add("active");if(which==="messages")document.querySelector("#moduleNav button:last-child")?.classList.add("active");if(which==="messages")loadSubmissions();if(which==="accounts")loadAdmins();if(which==="home")loadHomeFeatures()}
async function selectModule(key){activeModule=key;renderNav();showPanel("editor");const m=modules.find(x=>x[0]===key);$("moduleTitle").textContent=m[1];$("moduleHelp").textContent="Kelola "+m[1].toLowerCase()+". Konten berstatus Terbit dapat dilihat publik.";newForm();await loadItems()}
async function upload(file,folder){
 if(!file)return null;
 const imageTypes={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"};
 const isPdf=file.type==="application/pdf";
 const ext=isPdf?"pdf":imageTypes[file.type];
 if(!ext)throw new Error("Format file tidak didukung. Gunakan JPG, PNG, WebP, GIF, atau PDF.");
 if(file.size>(isPdf?15:5)*1024*1024)throw new Error("Ukuran "+(isPdf?"PDF":"gambar")+" melebihi batas yang diizinkan.");
 const path=folder+"/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;
 const {data,error}=await db.storage.from("school-media").upload(path,file,{upsert:false,contentType:file.type,cacheControl:"3600"});
 if(error)throw error;
 return db.storage.from("school-media").getPublicUrl(data.path).data.publicUrl
}
async function loadItems(){
 const list=$("contentList");list.textContent="Memuat konten…";
 const {data,error}=await db.from("cms_items").select("*").eq("collection",activeModule).order("sort_order",{ascending:true}).order("created_at",{ascending:false});
 if(error){list.textContent="Gagal memuat: "+errText(error);return}
 allItems=data||[];renderItemList();
}
function renderItemList(){
 const list=$("contentList");list.replaceChildren();
 const q=($("contentSearch")?.value||"").trim().toLowerCase();
 const status=$("contentStatusFilter")?.value||"all";
 const category=$("contentCategoryFilter")?.value||"all";
 const categorySelect=$("contentCategoryFilter");
 if(categorySelect){
  const current=categorySelect.value;
  const cats=[...new Set(allItems.map(item=>item.content?.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"id"));
  categorySelect.replaceChildren(new Option("Semua kategori","all"));
  cats.forEach(name=>categorySelect.add(new Option(name,name)));
  categorySelect.value=cats.includes(current)?current:"all";
 }
 const filtered=allItems.filter(item=>(status==="all"||item.status===status)&&(category==="all"||item.content?.category===category)&&[item.title,item.summary,item.content?.category,item.content?.body].join(" ").toLowerCase().includes(q));
 if($("contentCount"))$("contentCount").textContent=filtered.length+" dari "+allItems.length+" konten";
 if(!filtered.length){list.textContent=allItems.length?"Tidak ada konten yang cocok dengan pencarian/filter.":"Belum ada konten. Tambahkan melalui formulir di atas.";return}
 filtered.forEach(item=>{
  const row=document.createElement("div");row.className="admin-item";
  const info=document.createElement("div");info.className="admin-item-info";
  if(item.image_url){const thumb=document.createElement("img");thumb.className="admin-thumb";thumb.src=item.image_url;thumb.alt="";thumb.loading="lazy";info.append(thumb)}
  const textWrap=document.createElement("div");const title=document.createElement("b");title.textContent=item.title;
  const meta=document.createElement("small");meta.textContent=(item.content?.category?item.content.category+" · ":"")+(item.status==="published"?"Terbit":item.status==="archived"?"Arsip":"Draf")+" · Urutan "+(item.sort_order??0);textWrap.append(title,meta);info.append(textWrap);
  if(item.collection==="downloads"&&item.content?.url){const doc=document.createElement("a");doc.href=item.content.url;doc.target="_blank";doc.rel="noopener";doc.className="admin-doc-link";doc.textContent="Buka dokumen ↗";info.append(doc)}
  const actions=document.createElement("div");actions.className="admin-actions";const edit=document.createElement("button");edit.className="admin-btn alt";edit.textContent="Edit";edit.onclick=()=>fill(item);
  const del=document.createElement("button");del.className="admin-btn red";del.textContent="Hapus";del.disabled=!["super_admin","admin"].includes(currentRole);del.title=del.disabled?"Hak akses Anda tidak mencakup penghapusan konten":"";
  del.onclick=async()=>{if(!confirm("Hapus konten "+item.title+"?"))return;const {error}=await db.from("cms_items").delete().eq("id",item.id);if(error)say("Gagal menghapus: "+errText(error));else{say("Konten dihapus.");loadItems();refreshMetrics()}};
  actions.append(edit,del);row.append(info,actions);list.append(row)
 });
}
function fill(item){
 editing=item;field("itemId",item.id);field("itemTitle",item.title);field("itemStatus",item.status);field("itemSummary",item.summary);
 field("itemCategory",item.content?.category);field("itemDate",item.event_date||"");field("itemMeta",item.content?.time||item.content?.location||"");
 field("itemUrl",item.content?.url);field("itemBody",item.content?.body);field("itemSort",item.sort_order??0);
 if($("mediaPreview"))$("mediaPreview").textContent=[item.image_url?"Foto tersimpan":"",item.content?.url?"Tautan dokumen tersimpan":""].filter(Boolean).join(" · ")||"Belum ada media tersimpan.";
 refreshInspector();window.scrollTo({top:0,behavior:"smooth"})
}
$("contentSearch")?.addEventListener("input",renderItemList);
$("contentStatusFilter")?.addEventListener("change",renderItemList);
$("contentCategoryFilter")?.addEventListener("change",renderItemList);
$("itemImage")?.addEventListener("change",()=>{const f=$("itemImage").files?.[0];if($("mediaPreview"))$("mediaPreview").textContent=f?"Foto dipilih: "+f.name:"Tidak ada foto baru dipilih."});
$("itemFile")?.addEventListener("change",()=>{const f=$("itemFile").files?.[0];if($("mediaPreview"))$("mediaPreview").textContent=f?"File dipilih: "+f.name:"Tidak ada file baru dipilih."});
$("newItemBtn").onclick=newForm;
$("contentForm").addEventListener("submit",async e=>{
 e.preventDefault();const btn=e.submitter;btn.disabled=true;btn.textContent="Menyimpan…";
 try{
  const title=$("itemTitle").value.trim();if(!title)throw new Error("Judul wajib diisi.");
  const payload={collection:activeModule,title,summary:$("itemSummary").value.trim(),status:$("itemStatus").value,event_date:$("itemDate").value||null,sort_order:Math.max(0,Number($("itemSort").value)||0),content:{category:$("itemCategory").value.trim(),time:$("itemMeta").value.trim(),location:$("itemMeta").value.trim(),url:$("itemUrl").value.trim(),body:$("itemBody").value.trim()},updated_at:new Date().toISOString()};
  const file=$("itemImage").files?.[0];if(file)payload.image_url=await upload(file,"cms");
  const documentFile=$("itemFile")?.files?.[0];if(documentFile)payload.content.url=await upload(documentFile,"documents");
  if(editing){const {error}=await db.from("cms_items").update(payload).eq("id",editing.id);if(error)throw error}
  else{payload.created_by=user.id;const {error}=await db.from("cms_items").insert(payload);if(error)throw error}
  say("Konten berhasil disimpan.");newForm();await loadItems();await refreshMetrics();
 }catch(e){say("Gagal menyimpan konten: "+errText(e))}
 finally{btn.disabled=false;btn.textContent="Simpan konten"}
});
async function loadSettings(){
 const {data,error}=await db.from("site_settings").select("*").eq("id","site").maybeSingle();if(error)throw error;
 const keys=["school_name","major_name","address","phone","hours","hero_title","hero_subtitle","about_title","about_text","vision","mission"];keys.forEach(k=>field(k,data?.[k]||""));field("school_email",data?.email||"");
}
$("settingsForm").addEventListener("submit",async e=>{
 e.preventDefault();const btn=e.submitter;btn.disabled=true;
 try{const keys=["school_name","major_name","address","phone","hours","hero_title","hero_subtitle","about_title","about_text","vision","mission"];const payload={id:"site",updated_at:new Date().toISOString()};keys.forEach(k=>payload[k]=$(k).value.trim());payload.email=$("school_email").value.trim();const file=$("logoFile").files?.[0];if(file)payload.logo_url=await upload(file,"school");const {error}=await db.from("site_settings").upsert(payload,{onConflict:"id"});if(error)throw error;say("Profil sekolah berhasil diperbarui.")}
 catch(e){say("Gagal menyimpan profil: "+errText(e))}finally{btn.disabled=false}
});
let homeFeatured={programs:[],news:[],events:[]};
async function loadHomeFeatures(){
 const status=$("homeFeatureStatus");if(status){status.textContent="Memuat konten terbit…";status.classList.remove("hidden")}
 const {data,error}=await db.from("cms_items").select("id,title,collection,status,summary,content").eq("status","published").order("sort_order",{ascending:true}).order("created_at",{ascending:false});
 if(error){if(status)status.textContent="Gagal memuat konten: "+errText(error);return}
 const {data:settings}=await db.from("site_settings").select("home_featured").eq("id","site").maybeSingle();
 homeFeatured=settings?.home_featured||{programs:[],news:[],events:[]};
 const groups=[["programs","homePrograms","programs",3],["news","homeNews","news",4],["events","homeEvents","events",3]];
 groups.forEach(([collection,target,key,max])=>{
  const host=$(target);host.replaceChildren();
  const records=(data||[]).filter(x=>key==="news"?(x.collection==="news"||x.collection==="announcements"):x.collection===collection);
  if(!records.length){host.textContent="Belum ada konten terbit pada kategori ini.";return}
  records.forEach(item=>{
   const label=document.createElement("label");label.className="feature-pick";
   const input=document.createElement("input");input.type="checkbox";input.value=item.id;input.checked=(homeFeatured[key]||[]).includes(item.id);input.dataset.featureGroup=key;
   const text=document.createElement("span");text.textContent=item.title;
   const small=document.createElement("small");small.textContent=(item.content?.category||item.collection)+" · "+(item.summary||"Tanpa ringkasan").slice(0,95);text.append(small);
   label.append(input,text);host.append(label);
  });
  host.dataset.max=String(max);
 });
 if(status)status.textContent="Pilihan beranda dimuat. Maksimum: 3 program, 4 berita, 3 agenda.";
}
async function saveHomeFeatures(){
 const status=$("homeFeatureStatus"),btn=$("saveHomeFeatures");btn.disabled=true;
 try{
  const selected={programs:[],news:[],events:[]};
  document.querySelectorAll("[data-feature-group]:checked").forEach(input=>selected[input.dataset.featureGroup].push(input.value));
  for(const [key,target] of [["programs","homePrograms"],["news","homeNews"],["events","homeEvents"]]){
   const max=Number($(target).dataset.max)||0;if(selected[key].length>max)throw new Error("Pilihan "+key+" maksimal "+max+" konten.");
  }
  const {error}=await db.from("site_settings").upsert({id:"site",home_featured:selected,updated_at:new Date().toISOString()},{onConflict:"id"});
  if(error)throw error;homeFeatured=selected;
  status.textContent="Pengaturan konten unggulan beranda berhasil disimpan.";status.classList.remove("hidden");
 }catch(e){status.textContent="Gagal menyimpan: "+errText(e);status.classList.remove("hidden")}
 finally{btn.disabled=false}
}
function refreshInspector(){
 const status=$("itemStatus")?.value||"draft";
 const label=status==="published"?"Published":status==="archived"?"Archived":"Draft";
 const el=$("inspectorStatus");if(el)el.textContent=label;
 const dot=document.querySelector(".status-dot");if(dot)dot.style.background=status==="published"?"#21b879":status==="archived"?"#94a3ad":"#e5a63b";
 const host=$("inspectorThumbnail");if(!host)return;
 const file=$("itemImage")?.files?.[0],url=file?URL.createObjectURL(file):(editing?.image_url||"");
 host.replaceChildren();if(url){const img=document.createElement("img");img.src=url;img.alt="Thumbnail konten";host.append(img);if(file)img.onload=()=>URL.revokeObjectURL(url)}else{const span=document.createElement("span");span.textContent="Belum ada gambar";host.append(span)}
}
function inspectorSubmit(status){$("itemStatus").value=status;refreshInspector();if(!$("itemTitle").value.trim()){$("itemTitle").focus();say("Isi judul konten sebelum menyimpan.");return}$("contentForm").requestSubmit()}
$("inspectorPublish")?.addEventListener("click",()=>inspectorSubmit("published"));
$("inspectorDraft")?.addEventListener("click",()=>inspectorSubmit("draft"));
$("inspectorUnpublish")?.addEventListener("click",()=>inspectorSubmit("draft"));
$("itemStatus")?.addEventListener("change",refreshInspector);
$("itemImage")?.addEventListener("change",refreshInspector);
function previewCurrentItem(){
 const title=$("itemTitle").value.trim()||"Judul konten";
 const category=$("itemCategory").value.trim()||modules.find(x=>x[0]===activeModule)?.[1]||"Informasi sekolah";
 const summary=$("itemSummary").value.trim();
 const bodyText=$("itemBody").value.trim();
 const imageFile=$("itemImage").files?.[0];
 const imageUrl=imageFile?URL.createObjectURL(imageFile):(editing?.image_url||"");
 const host=$("previewBody");host.replaceChildren();
 const cat=document.createElement("div");cat.className="preview-category";cat.textContent=category;
 const h=document.createElement("h1");h.textContent=title;
 const desc=document.createElement("p");desc.className="preview-summary";desc.textContent=summary||"Ringkasan belum diisi.";
 const meta=document.createElement("div");meta.className="preview-meta";meta.textContent=[$("itemDate").value,$("itemMeta").value,$("itemStatus").value==="published"?"Pratinjau status: Terbit":"Pratinjau draf"].filter(Boolean).join(" · ");
 host.append(cat,h,desc,meta);
 if(imageUrl){const img=document.createElement("img");img.src=imageUrl;img.alt=title;host.append(img);if(imageFile)img.onload=()=>URL.revokeObjectURL(imageUrl)}
 const body=document.createElement("div");body.className="preview-copy";body.textContent=bodyText||"Isi lengkap belum ditambahkan.";host.append(body);
 if($("itemUrl").value.trim()){const link=document.createElement("p");const a=document.createElement("a");try{const u=new URL($("itemUrl").value.trim(),location.origin);if(["http:","https:","mailto:","tel:"].includes(u.protocol)){a.href=u.href;if(["http:","https:"].includes(u.protocol)){a.target="_blank";a.rel="noopener"}a.textContent="Tautan terkait ↗";link.append(a);host.append(link)}}catch{}}
 $("previewTitle").textContent="Pratinjau · "+title;
 $("adminPreviewDialog").showModal();
}
$("previewItemBtn")?.addEventListener("click",previewCurrentItem);
$("closePreviewBtn")?.addEventListener("click",()=>$("adminPreviewDialog").close());
$("adminPreviewDialog")?.addEventListener("click",e=>{if(e.target===$("adminPreviewDialog"))$("adminPreviewDialog").close()});
$("saveHomeFeatures")?.addEventListener("click",saveHomeFeatures);
$("reloadHomeFeatures")?.addEventListener("click",loadHomeFeatures);
document.addEventListener("change",e=>{
 if(e.target.matches("[data-feature-group]")){
  const group=e.target.dataset.featureGroup,host=$(group==="programs"?"homePrograms":group==="news"?"homeNews":"homeEvents");
  const max=Number(host?.dataset.max)||0;
  if(host.querySelectorAll("[data-feature-group]:checked").length>max){e.target.checked=false;const status=$("homeFeatureStatus");status.textContent="Batas pilihan tercapai (maksimal "+max+").";status.classList.remove("hidden")}
 }
});
async function loadSubmissions(){
 const list=$("submissionList");list.textContent="Memuat pesan…";const {data,error}=await db.from("school_submissions").select("*").order("created_at",{ascending:false}).limit(100);if(error){list.textContent="Tidak dapat memuat pesan: "+errText(error);return}list.replaceChildren();
 if(!data?.length){list.textContent="Belum ada pesan masuk.";return}
 data.forEach(s=>{const el=document.createElement("article");el.className="submission";const h=document.createElement("h4");h.textContent=(s.name||"Pengunjung")+" · "+s.submission_type;const p=document.createElement("p");p.textContent=(s.subject?s.subject+"\n":"")+(s.message||"");const meta=document.createElement("small");meta.textContent=(s.contact||"Tanpa kontak")+" · "+new Date(s.created_at).toLocaleString("id-ID")+" · "+s.status;const controls=document.createElement("div");controls.className="admin-actions";const sel=document.createElement("select");sel.className="admin-btn alt";["new","in_progress","resolved","archived"].forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent={new:"Baru",in_progress:"Diproses",resolved:"Selesai",archived:"Arsip"}[v];if(v===s.status)o.selected=true;sel.append(o)});sel.onchange=async()=>{const {error}=await db.from("school_submissions").update({status:sel.value,handled_by:user.id,handled_at:new Date().toISOString()}).eq("id",s.id);if(error)say("Gagal memperbarui status: "+errText(error));else say("Status pesan diperbarui.")};controls.append(sel);el.append(h,p,meta,controls);list.append(el)});
}
async function refreshMetrics(){
 const [a,b,c]=await Promise.all([db.from("cms_items").select("id,status",{count:"exact"}),db.from("school_submissions").select("id",{count:"exact",head:true}),db.from("site_visits").select("id",{count:"exact",head:true})]);
 $("metricAll").textContent=a.count??"—";$("metricPublished").textContent=(a.data||[]).filter(x=>x.status==="published").length;$("metricMessages").textContent=b.count??"—";$("metricVisits").textContent=c.count??"—";
}
async function enter(sessionUser){
 if(enteringUserId===sessionUser.id)return;
 enteringUserId=sessionUser.id;
 user=sessionUser;$("loginPanel").classList.add("hidden");$("appPanel").classList.remove("hidden");$("logoutBtn").classList.remove("hidden");
 const {data:membership,error}=await db.from("admin_users").select("role").eq("user_id",user.id).maybeSingle();
 if(error||!membership){enteringUserId=null;$("appPanel").classList.add("hidden");$("loginPanel").classList.remove("hidden");$("logoutBtn").classList.add("hidden");say("Akun berhasil login tetapi belum terdaftar sebagai pengelola website. Hubungi super admin sekolah untuk memberikan akses.",true);return}
 currentRole=membership.role;say("Login berhasil sebagai "+membership.role+".");renderNav();await selectModule(activeModule);await loadSettings();await refreshMetrics();
}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;try{const {error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error)throw error;say("Memeriksa hak akses akun…",true)}catch(e){say("Login gagal: "+errText(e),true)}finally{btn.disabled=false}});
$("forgotPasswordBtn").onclick=async()=>{
 const email=$("email").value.trim();
 if(!email){say("Masukkan email akun terlebih dahulu, lalu klik Lupa kata sandi.",true);$("email").focus();return}
 const btn=$("forgotPasswordBtn");btn.disabled=true;
 try{
  const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:"https://web-smk-eta.vercel.app/admin.html"});
  if(error)throw error;
  say("Jika email terdaftar, tautan reset kata sandi telah dikirim. Periksa kotak masuk dan folder spam.",true);
 }catch(e){say("Gagal mengirim tautan reset: "+errText(e),true)}
 finally{btn.disabled=false}
};
$("resetPasswordForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const password=$("newPassword").value,confirmPassword=$("confirmPassword").value;
 if(password.length<8){say("Kata sandi minimal 8 karakter.",true);return}
 if(password!==confirmPassword){say("Konfirmasi kata sandi tidak sama.",true);return}
 const btn=e.submitter;btn.disabled=true;
 try{
  const {error}=await db.auth.updateUser({password});
  if(error)throw error;
  say("Kata sandi berhasil diperbarui. Silakan masuk menggunakan kata sandi baru.",true);
  $("resetPasswordPanel").classList.add("hidden");$("loginForm").classList.remove("hidden");$("resetPasswordForm").reset();
  await db.auth.signOut();
 }catch(e){say("Gagal memperbarui kata sandi: "+errText(e),true)}
 finally{btn.disabled=false}
});
$("logoutBtn").onclick=async()=>{await db.auth.signOut();location.reload()};
if(!db){say("Supabase belum dikonfigurasi. Periksa supabase-config.js.",true)}else{
 db.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){ recoveryMode=true; $("loginPanel").classList.remove("hidden");$("loginForm").classList.add("hidden");$("resetPasswordPanel").classList.remove("hidden");say("Tautan pemulihan valid. Silakan buat kata sandi baru.",true);return}if(session?.user)queueMicrotask(()=>enter(session.user).catch(e=>say("Gagal memuat dashboard: "+errText(e))))});
 db.auth.getSession().then(({data,error})=>{if(error)say(errText(error),true);if(data?.session?.user&&!recoveryMode)enter(data.session.user).catch(e=>say(errText(e)))});
}

async function loadAdmins(){
 const list=$("accountList");list.textContent="Memuat daftar pengelola…";
 const {data,error}=await db.from("admin_users").select("user_id,email,role,created_at").order("created_at");
 if(error){list.textContent="Gagal memuat akun: "+errText(error);return}
 list.replaceChildren();
 if(!data?.length){list.textContent="Belum ada akun pengelola.";return}
 data.forEach(a=>{
  const row=document.createElement("div");row.className="admin-item";const info=document.createElement("div");const name=document.createElement("b");name.textContent=a.email||a.user_id;const uid=document.createElement("small");uid.textContent=a.user_id;info.append(name,uid);
  const actions=document.createElement("div");actions.className="admin-actions";const role=document.createElement("select");role.className="admin-btn alt";["super_admin","admin","editor","teacher"].forEach(r=>{const o=document.createElement("option");o.value=r;o.textContent={super_admin:"Super Admin",admin:"Admin",editor:"Editor",teacher:"Guru"}[r];if(r===a.role)o.selected=true;role.append(o)});role.onchange=async()=>{const {error}=await db.from("admin_users").update({role:role.value}).eq("user_id",a.user_id);if(error){say("Gagal mengubah hak akses: "+errText(error));loadAdmins()}else say("Hak akses akun diperbarui.")};
  const del=document.createElement("button");del.className="admin-btn red";del.textContent="Cabut akses";del.disabled=a.user_id===user.id;del.title=del.disabled?"Akun yang sedang digunakan tidak dapat mencabut aksesnya sendiri":"";del.onclick=async()=>{if(!confirm("Cabut akses pengelola untuk "+(a.email||a.user_id)+"?"))return;const {error}=await db.from("admin_users").delete().eq("user_id",a.user_id);if(error)say("Gagal mencabut akses: "+errText(error));else{say("Akses pengelola dicabut.");loadAdmins();refreshMetrics()}};actions.append(role,del);row.append(info,actions);list.append(row)
 });
}
$("accountForm").addEventListener("submit",async e=>{
 e.preventDefault();const btn=e.submitter;btn.disabled=true;
 try{const payload={user_id:$("accountUid").value.trim(),email:$("accountEmail").value.trim(),role:$("accountRole").value};const {error}=await db.from("admin_users").insert(payload);if(error)throw error;e.target.reset();say("Akun pengelola berhasil didaftarkan.");await loadAdmins()}
 catch(e){say("Gagal mendaftarkan akun: "+errText(e)+". Pastikan User ID sudah dibuat di Supabase Authentication.")}
 finally{btn.disabled=false}
});
