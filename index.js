const wait = (ms) => new Promise((resolve) => setTimeout(resolve, (ms * 1000)));
const $ = (id) => document.getElementById(id)

import { sendNotification } from "./notification.js";

import {
  getLocals,
  getLocal,
  createLocal,
  updateLocal,
  completeLocal,
  deleteLocal
} from "./database.js";

const createlocalButton = $('createLocalButton')
const localContainer = $("localContainer");
const localDialog = $("localCreate");
const localForm = $("localCreateFrm");
const status = $("appStatus");
let editingLocalId = null;
let currentSearch = null;

const button = document.getElementById("notificationButton");
button.addEventListener("click", () => {
  Notification.requestPermission().then((result) => {
    if (result === "granted") {
      sendNotification("Test Notification", "Sent");
    }
  });
});

//local
const queryString1 = window.location.search;
const urlParams1 = new URLSearchParams(queryString1);
const searchQuery1 = urlParams1.get('query');
currentSearch = searchQuery1;

function openlocalCreateDialog() {
    if (localDialog && typeof localDialog.showModal === "function") {
        localDialog.showModal();
    }
}

async function renderLocals(searchQuery = currentSearch) {
    const localContainer = document.getElementById("localContainer");
    if (!localContainer) return;

    const locals = await getLocals();
    
    const formatShortDate = (datetimeLocalStr) => {
    if (!datetimeLocalStr) return "";

    const dateObj = new Date(datetimeLocalStr);
    const today = new Date();

    // Strip hours/minutes/seconds to accurately check if it is the same calendar day
    const isToday = dateObj.setHours(0,0,0,0) === today.setHours(0,0,0,0);
    
    // Re-parse the original string to get the user's selected time back
    const finalDate = new Date(datetimeLocalStr);
    const dateStr = finalDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    return isToday 
        ? `Today ${finalDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(' ', '')}`
        : dateStr;
    };


    localContainer.innerHTML = "";

    locals
        .filter(local => !local.completedAt)
        .filter(local => !searchQuery || local.title.toLowerCase().includes(searchQuery.toLowerCase()))
        .forEach(local => {
        const delay = new Date(local.date).getTime() - Date.now();
        let color;
        console.log(delay)
        if (delay > 0) {
            color = `var(--text-color2)`
            setTimeout(() => {
                sendNotification("Local Task", local.title)
            }, delay)
        } else {
            color = `#ff453a`
        }
        const point = document.createElement("div");
        point.className = "point";
        point.innerHTML = `<div class="point-row">
            <button class="point-complete-btn" data-id="${local.id}" aria-label="Complete ${local.title}"></button>
            <div class="point-content">
                <span>${local.title}</span>
                <p style="color: ${color};" class="content-text">${formatShortDate(local.date)}</p>
            </div>
        </div>
        <button class="point-delete-btn" data-id="${local.id}"><img class="ico" src="assets/icons/trash.svg" alt="trash"></button>`;
        localContainer.appendChild(point);
    });
}
       
if (localForm) {
    localForm.addEventListener("submit", async (event) => { 
       
        console.log("Form submitted");
        const formData = new FormData(localForm);
        const title = formData.get("title");
        const date = formData.get("date");
        const tag = formData.get("tag") ?? 0;
        console.log("Form read: ", title, date, tag);
        if (!title) { return; }
    
        if (editingLocalId) {
            await updateLocal(editingLocalId, title, date, tag);
            editingLocalId = null;
        } else {
            await createLocal(title, date, tag);
        }
    
        renderLocals();
    });
}

if (createlocalButton) {
    createlocalButton.addEventListener("click", async () => {
        editingLocalId = null;
        openlocalCreateDialog();
    });
}

if (localContainer) {
    localContainer.addEventListener("click", async (event) => {
        console.log("local container clicked");

        const completeButton = event.target.closest(".point-complete-btn");
 
    if (completeButton) {
        const id = completeButton.dataset.id;
 
        // Let the check land visually before the row disappears.
        completeButton.classList.add("checked");
        await new Promise(resolve => setTimeout(resolve, 360));
 
        

        const result = await completeLocal(id);
        console.log("Completed:", id, result);
 
        await renderLocals();
        
        return;
    }

    const button = event.target.closest(".point-delete-btn");

    if (button) {
        const id = button.dataset.id;

        await deleteLocal(id);

        await renderLocals();
        return;
    }
    console.log("Clicked on a local item");

    const point = event.target.closest(".point");

    if (!point) return;

    const local = await getLocal(point.querySelector(".point-delete-btn").dataset.id);

        if (!local) return;

        editingLocalId = local.id;
        localForm.querySelector('[name="title"]').value = local.title;
        localForm.querySelector('[name="date"]').value = local.date;
        localForm.querySelector('[name="tag"]').value = Object.keys(tags).find(
            tagIndex => tags[tagIndex] === local.tag
        ) || "0";
        localTagInput.value = localForm.querySelector('[name="tag"]').value;
        localFilterButton.querySelector("img").src = tags[localTagInput.value];
        openlocalCreateDialog();

})}















if (localContainer) renderLocals();