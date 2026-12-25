const wait = (ms) => new Promise((resolve) => setTimeout(resolve, (ms * 1000)));
const $ = (id) => document.getElementById(id)

import { enableNotifications, schedulePushNotification } from './notification.js';

const Public_Key = 'BGZ5LAH8TmjY1nfhdDHtw-DPUKX_L2kz2qsB5ElErWZZ7_9qKYvOTnRwRg-2m-4AIvJgv_WkDNEZRLBwwdufsY8'
const Max_Timeout = 2_147_483_647


import {
  getLocals,
  getLocal,
  createLocal,
  updateLocal,
  completeLocal,
  deleteLocal,
  createSyncs,
  getSyncs,
  getSync,
  updateSyncs,
  deleteSyncs,
} from "./database.js";

const createlocalButton = $('createLocalButton')
const createSyncButton = $('createSyncButton')
const localContainer = $("localContainer");
const localDialog = $("localCreate");
const localForm = $("localCreateFrm");
const syncListCreate = $('syncListCreate')
const syncListForm = $('syncListCreateFrm')
const status = $("appStatus");
let editingLocalId = null;
let editingSyncId = null;
let currentSearch = null;

const button = document.getElementById("notificationButton");
button.addEventListener("click", async () => {
  try {
    const subscription = await enableNotifications(Public_Key)
    if (!subscription) return

    await schedulePushNotification({
      id: `test-${crypto.randomUUID()}`,
      title: "Notifier test",
      content: "Push delivery is working.",
      dueAt: Date.now() + 5_000,
    })
    console.info("Push test scheduled; it should arrive within about a minute.")
    await renderLocals()
  } catch (error) {
    console.error("Failed to schedule push test", error)
  }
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
        const dueAt = new Date(local.date).getTime();
        const delay = dueAt - Date.now();
        let color;
        console.log(delay)
        if (delay > 0) {
            color = `var(--text-color2)`
            schedulePushNotification({
                id: local.id,
                title: 'Local Tast',
                content: local.title,
                dueAt,
            }).catch((error) => {
                console.error("Failed to schedule notification for", local.id, error)
            })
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
        event.preventDefault();
       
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
    
        await renderLocals();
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



//sync lists

function opensyncListCreateDialog() {
    if (syncListCreate && typeof syncListCreate.showModal === "function") {
        syncListCreate.showModal();
    }
}

if (syncListForm) {
    syncListForm.addEventListener("submit", async (event) => { 
       
        console.log("Form submitted");
        const formData = new FormData(syncListForm);
        const title = formData.get("title");
        if (!title) { return; }

        const code = Math.floor(100000 + Math.random() * 900000).toString();
    
        if (editingLocalId) {
            await updateSyncs(editingLocalId, title, code);
            editingLocalId = null;
        } else {
            await createSyncs(title, code);
        }
    
        renderLocals();
    });
}

if (createSyncButton) {
    createSyncButton.addEventListener("click", async () => {
        editingSyncId = null;
        opensyncListCreateDialog();
    });
}

async function renderSyncedLists() {
    const mainContainer = document.getElementById("main");
    if (!mainContainer) return;

    const syncs = await getSyncs();
    

    syncs
        .forEach(sync => {
        const div = document.createElement("div");
        div.className = "column-section mainContent";
        div.innerHTML = `
            <div style="justify-content: space-between; width: 80%;" class="row-section"><h5 style="margin: 0;">${sync.title}</h5> <button id="syncListButton" style="color: var(--accent-color3); "><img style="height: 1.2rem;" src="assets/icons/refresh-ccw.svg"></button></div>
            <hr style="margin-bottom: 2rem; width: 85%;">
            <div id="syncContainer"></div>`;
        mainContainer.appendChild(div);
    });
}














if (localContainer) renderLocals();
if ($('main')) renderSyncedLists()