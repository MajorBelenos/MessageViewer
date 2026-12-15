

const STORAGE_KEY = "messages_lus";
let allMessages = [];

function getLus() {
	return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
}

function appliquerLus(remplacer) {
	const lus = getLus();
	Array.from(document.getElementById("messages").children).forEach(div => {
		if (remplacer || div.id in lus) div.classList.toggle("lu", !!lus[div.id]);
	});
}

function echapper(texte) {
	const codes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
	return String(texte).replace(/[&<>"']/g, c => codes[c]);
}

function setLu(id, value) {
	const lus = getLus();
	//console.log(id + " - " + value);
	lus[id] = value;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(lus));
}



window.addEventListener("load", function () {

	if (document.getElementById("fileInput")) {
		document.getElementById("fileInput").addEventListener("change", e => {
			const file = e.target.files[0];
			if (!file) return;

			const reader = new FileReader();
			reader.onload = ev => {
				const data = JSON.parse(ev.target.result);
				// si le fichier contient directement un tableau de messages
				const messages = Array.isArray(data) ? data : data.messages;
				allMessages = Array.isArray(data) ? data : data.messages;
				afficher(messages);
			};
			reader.readAsText(file, "utf-8");
		});
	}
	if (document.getElementById("exportBtn")) {
		document.getElementById("exportBtn").addEventListener("click", () => {

			const data = JSON.stringify(localStorage.getItem(STORAGE_KEY));
			const blob = new Blob([data], {
				type: "application/json"
			});

			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = "messages_lus.json";
			a.click();
			URL.revokeObjectURL(url);
		});

		// bouton Import
		document.getElementById("importBtn").addEventListener("click", () => {
			document.getElementById("importLusInput").click();
		});

		document.getElementById("importLusInput").addEventListener("change", e => {
			const file = e.target.files[0];
			if (!file) return;

			const reader = new FileReader();
			reader.onload = function (e) {
				try {
					const data = JSON.parse(e.target.result);
					const lus = JSON.parse(data || "{}");


					localStorage.setItem(STORAGE_KEY, JSON.stringify(lus));
					appliquerLus(true);

					alert("Import réussi !");
				} catch (error) {
					alert("Fichier invalide.");
				}
			};

			reader.readAsText(file, "utf-8");
			e.target.value = "";
		});

	}
});


window.addEventListener("load", function () {
	const container = document.getElementById("messages");
	if (!container) return;

	container.addEventListener("click", e => {
		if (e.target.closest("video, audio")) return; // ne pas masquer en lançant la lecture
		const div = e.target.closest(".message");
		if (!div) return;
		setLu(div.id, div.classList.toggle("lu"));
	});

	appliquerLus();
});


// Enregistre la page telle qu'elle est affichée (messages générés inclus)
function sauvegarderPage() {
	const container = document.getElementById("messages");
	if (!container || container.children.length === 0) {
		alert("Aucun message à enregistrer.");
		return;
	}

	const html = "<!DOCTYPE html>\n" + document.documentElement.outerHTML;
	const blob = new Blob([html], { type: "text/html;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = "messages.html";
	a.click();
	URL.revokeObjectURL(url);
}

window.addEventListener("load", function () {
	const btn = document.getElementById("saveHtmlBtn");
	if (btn) btn.addEventListener("click", sauvegarderPage);
});


// Options d'affichage : une case à cocher <-> une classe sur <body>
const OPTIONS = [
	{ checkbox: "optHideReactions", classe: "hide-reactions" },
	{ checkbox: "optHideDates", classe: "hide-dates" },
	// les émojis sont retirés du texte à la génération : il faut ré-afficher
	{ checkbox: "optHideEmojis", classe: "hide-emojis", reafficher: true }
];

// Retire les émojis/smileys d'un texte (pictogrammes, sélecteurs de variante,
// liens ZWJ, teintes de peau, drapeaux)
function sansEmojis(texte) {
	return texte
		.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}‍︎️⃣]/gu, "")
		.replace(/[ \t]{2,}/g, " ")
		.trim();
}
// Applique l'option "sans émojis" directement sur les textes déjà affichés
function appliquerEmojis() {
	const masquer = document.body.classList.contains("hide-emojis");
	document.querySelectorAll("#messages .texte[data-brut]").forEach(el => {
		const brut = el.getAttribute("data-brut");
		el.textContent = masquer ? sansEmojis(brut) : brut;
	});
}
const OPTIONS_KEY = "options_affichage";

function lireOptions() {
	try { return JSON.parse(localStorage.getItem(OPTIONS_KEY) || "{}"); }
	catch (e) { return {}; }
}

window.addEventListener("load", function () {
	const saved = lireOptions();
	OPTIONS.forEach(opt => {
		const cb = document.getElementById(opt.checkbox);
		if (!cb) return;
		// état initial : classe déjà présente (page enregistrée) ou préférence mémorisée
		cb.checked = document.body.classList.contains(opt.classe) || !!saved[opt.classe];
		document.body.classList.toggle(opt.classe, cb.checked);
		cb.addEventListener("change", () => {
			document.body.classList.toggle(opt.classe, cb.checked);
			const o = lireOptions();
			o[opt.classe] = cb.checked;
			try { localStorage.setItem(OPTIONS_KEY, JSON.stringify(o)); } catch (e) { }
			if (opt.reafficher) appliquerEmojis();
		});
	});
});


function afficher(messages) {
	const container = document.getElementById("messages");
	container.innerHTML = "\n";
	const lus = getLus();

	messages
		.sort((a, b) => a.timestamp - b.timestamp)
		.forEach(msg => {

			if (msg.isUnsent) return;
			const id = msg.timestamp + "_" + msg.senderName
			const div = document.createElement("div");
			div.className = "message";
			div.id = id;
			if (lus[id]) div.classList.add("lu");

			const texte = document.body.classList.contains("hide-emojis")
				? sansEmojis(msg.text || "")
				: (msg.text || "");
			const date = new Date(msg.timestamp).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

			let html = `
<div class="sender">${echapper(msg.senderName)}</div><div class="date">${date}</div>
<div class="texte" data-brut="${echapper(msg.text || "")}">${echapper(texte)}</div>
				`;

			// médias
			if (msg.media && msg.media.length > 0) {
				html += `<div class="media">`;
				msg.media.forEach(m => {
					const src = echapper(`./messages/${m.uri}`);
					const ext = m.uri.split(".").pop().toLowerCase();
					if (["mp4", "webm", "mov"].includes(ext)) {
						html += `<video src="${src}" controls></video>`;
					} else if (["mp3", "ogg", "wav", "m4a", "aac"].includes(ext)) {
						html += `<audio src="${src}" controls></audio>`;
					} else {
						html += `<img src="${src}" alt="media">`;
					}
				});
				html += `</div>`;
			}

			// réactions
			if (msg.reactions?.length) {
				html += `<div class="reactions">`;
				msg.reactions.forEach(r => {
					const isHeart = r.reaction === "❤️" || r.reaction === "❤" || r.reaction === "♥️";
					html += `<span class="reaction ${isHeart ? "heart" : ""}">${echapper(r.reaction)}</span>`;
				});
				html += `</div>`;
			}

			//html += `<div class="date">${date}</div>`;

			div.innerHTML = html;


			container.appendChild(div);
			container.appendChild(document.createTextNode("\n"));
		});
}


