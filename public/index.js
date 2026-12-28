const wait = (ms) => new Promise((resolve) => setTimeout(resolve, (ms * 1000)));
const $ = (id) => document.getElementById(id)

import { sync } from "./sync.js";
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
  createSyncLists,
  getSyncLists,
  getSyncList,
  updateSyncLists,
  deleteSyncLists,
  createSyncs,
  getSyncs,
  getSync,
  updateSyncs,
  deleteSyncs,
  completeSync,
} from "./database.js";

const createlocalButton = $('createLocalButton')
const localButton = $('localButton')
const createSyncButton = $('createSyncButton')
const localContainer = $("localContainer");
const localDialog = $("localCreate");
const localForm = $("localCreateFrm");
const syncListCreate = $('syncListCreate')
const syncListForm = $('syncListCreateFrm')
const syncCreate = $('syncItemCreate')
const syncForm = $('syncItemCreateFrm')
const createSyncItem = $('')
const SyncButton = $('')
const status = $("appStatus");
let editingLocalId = null;
let editingSyncId = null;
let editingSyncItemId = null
let currentSearch = null;

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Service worker registration failed", error)
    })
  })
}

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

localDialog.addEventListener("click", (event) => {
  if (event.target === localDialog) {
    localDialog.close();
  }
})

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
        .forEach( local => {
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
        
       
        console.log("Form submitted");
        const formData = new FormData(localForm);
        const title = formData.get("title");
        const date = formData.get("date");
        console.log("Form read: ", title, date);
        if (!title) { return; }
    
        if (editingLocalId) {
            await updateLocal(editingLocalId, title, date);
            editingLocalId = null;
        } else {
            await createLocal(title, date);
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
if (localButton) {
    localButton.addEventListener("click", async () => {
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
        openlocalCreateDialog();

})}



//sync lists

function opensyncListCreateDialog() {
    if (syncListCreate && typeof syncListCreate.showModal === "function") {
        syncListCreate.showModal();
        const actionButton = $('listActionInput');
        actionButton.value = 0;
        actionButton.querySelector('img').src = actions[0].icon;
        actionButton.querySelector('p').textContent = actions[0].label;
        syncListForm.querySelector('[name="title"]').required = true;
        syncListForm.querySelector('[name="code"]').required = false;
    }
}
const listActionInput = $('listActionInput')
const actions = {
  0: { icon: 'assets/icons/file-plus-corner.svg', label: 'New' },
  1: { icon: 'assets/icons/cloud-download.svg', label: 'Load' },
};
if (listActionInput) {
    const listTitleInput = syncListForm.querySelector('[name="title"]');
    const listCodeInput = syncListForm.querySelector('[name="code"]');

    listActionInput.addEventListener("click", () => {
        const nextTag = (Number(listActionInput.value || "0") + 1) % Object.keys(actions).length;
        listActionInput.value = nextTag;
        listActionInput.querySelector("img").src = actions[nextTag].icon;
        listActionInput.querySelector("p").textContent = actions[nextTag].label;
        listTitleInput.type = nextTag === 0 ? 'text' : 'hidden';
        listTitleInput.required = nextTag === 0;
        listCodeInput.type = nextTag === 0 ? 'hidden' : 'text';
        listCodeInput.required = nextTag !== 0;
    });
}
if (syncListForm) {
    $('listDeleteInput').addEventListener('click', async () => {
        if (!editingSyncId) {
            console.error("Cannot delete synced list: no list is selected");
            return;
        }

        await deleteSyncLists(editingSyncId);
        editingSyncId = null;
        syncListCreate.close();
        await refresh();
    });

    syncListForm.addEventListener("submit", async (event) => {
        
        const formData = new FormData(syncListForm);
        const title = formData.get("title");
        const action = $('listActionInput').value;
        let join;

        if (editingSyncId) {
            await updateSyncLists(editingSyncId, title);
            editingSyncId = null;
        } else if (action == 0) {
            const code = Array.from(crypto.getRandomValues(new Uint8Array(10)),
                (b) => b.toString(16).padStart(2, "0")).join("");
            await createSyncLists(title, code);
        } else {
            join = formData.get("code").trim();
        }

        await refresh(join);
    });
}

if (createSyncButton) {
    createSyncButton.addEventListener("click", async () => {
        editingSyncId = null;
        syncListForm.querySelector('[name="title"]').value = "";
        syncListForm.querySelector('[name="code"]').value = "";
        syncListForm.querySelector('[name="code"]').readOnly = false;
        syncListForm.querySelector('[name="title"]').type = 'text';
        syncListForm.querySelector('[name="code"]').type = 'hidden';
        syncListForm.querySelector('[name="action"]').hidden = false;
        syncListForm.querySelector('[name="delete"]').hidden = true;
        wait(1)
        opensyncListCreateDialog();
    });
}

syncListCreate.addEventListener("click", (event) => {
  if (event.target === syncListCreate) {
    syncListCreate.close();
  }
})


async function renderSyncedLists() {
    const mainContainer = document.getElementById("main");
    if (!mainContainer) return;
    mainContainer.querySelectorAll(".syncListSection").forEach((section) => section.remove());
    const syncs = await getSyncLists();
    

    syncs
        .forEach(sync => {
        const div = document.createElement("div");
        div.className = "column-section mainContent syncListSection";
        div.innerHTML = `
            <div style="justify-content: space-between; width: 80%;" class="row-section"><h5 style="margin: 0;">${sync.title}</h5><p style="color: var(--text-color2);" class="content-text">${sync.code}</p> <button class="syncListButton" id="syncListButton" style="color: var(--accent-color3); "><svg id="${sync.code}Create" style="height: 1.2rem;"xmlns="http://www.w3.org/2000/svg"width="24"height="24"viewBox="0 0 24 24"fill="none"stroke="currentColor"stroke-width="2"stroke-linecap="round"stroke-linejoin="round"><path d="M16 19h6" /><path d="M19 16v6" /><path d="M2 12a9 9 0 009 9 10 10 0 001.47-.117" /><path d="M2 3v5h5" /><path d="M20 12a9 9 0 00-9-9 9.75 9.75 0 00-6.74 2.74L2 8" /></svg></button></div>
            <hr style="margin-bottom: 2rem; width: 85%;">
            <div class="ItemContainer syncItemContainer" id="${sync.id}"></div>`;
        const button = div.querySelector('.syncListButton');
        button.addEventListener('click', (event) => {
            opensyncItemCreateDialog(sync.id)
        });

        mainContainer.appendChild(div);
    });
    await renderSyncs();
}

async function SyncListHandeler() {
    const mainContainer = document.getElementById("main");
    if (!mainContainer) return;

    mainContainer.addEventListener("click", async (event) => {
        if (event.target.closest("dialog")) return;
        if (event.target.closest(".point")) return;

        const container = event.target.closest(".syncListSection");
        if (!container) return;

        if (event.target.closest(".syncListButton")) return;

        const button = event.target.closest(".point-delete-btn");
        if (button) {
            const id = button.dataset.id;
            await deleteSyncs(id);
            await renderSyncs();
            return;
        }

        const code = event.target.closest(".content-text");
        if (code) {
            await navigator.clipboard.writeText(code.textContent);

            const html = `<div id="copyalert" class="alert" role="alert" aria-live="polite"><span>Copied Code</span><button type="button" class="alert-close" aria-label="Close">×</button></div>`;

            document.body.insertAdjacentHTML('beforeend', html);

            await wait(4);
            $('copyalert')?.remove();
            return
        }

        const itemContainer = container.querySelector(".syncItemContainer");
        if (!itemContainer) return;

        const syncList = await getSyncList(itemContainer.id);
        if (!syncList) return;

        const titleInput = syncListForm.querySelector('[name="title"]');
        const codeInput = syncListForm.querySelector('[name="code"]');

        editingSyncId = syncList.id;
        titleInput.type = "text";
        codeInput.type = "text";
        titleInput.value = syncList.title;
        codeInput.value = syncList.code;
        codeInput.readOnly = true;

        syncListForm.querySelector('[name="action"]').hidden = true;
        syncListForm.querySelector('[name="delete"]').hidden = false;
        opensyncListCreateDialog();
    });
}


//sync item

function opensyncItemCreateDialog(id) {
    document.getElementById('syncParentInput').value = null
    if (syncCreate && typeof syncCreate.showModal === "function") {
        document.getElementById('syncParentInput').value = id
        syncCreate.showModal();
    }
}

syncCreate.addEventListener("click", (event) => {
  if (event.target === syncCreate) {
    syncCreate.close();
  }
})

async function renderSyncs(searchQuery = currentSearch) {
    const syncItems = await getSyncs();
    document.querySelectorAll(".syncItemContainer").forEach((container) => {
        container.innerHTML = "";
    });
    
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

    syncItems
        .filter(item => !item.completedAt)
        .filter(item => !searchQuery || item.title.toLowerCase().includes(searchQuery.toLowerCase()))
        .forEach( item => {
        const itemContainer = document.getElementById(item.listId);
        if (!itemContainer) return;

        const dueAt = new Date(item.date).getTime();
        const delay = dueAt - Date.now();
        let color;
        if (delay > 0) {
            color = `var(--text-color2)`

            schedulePushNotification({
                id: item.id,
                title: 'Local Tast',
                content: item.title,
                dueAt,
            }).catch((error) => {
                console.error("Failed to schedule notification for", item.id, error)
            })
        } else {
            color = `#ff453a`
        }
        const point = document.createElement("div");
        point.className = "point";
        point.innerHTML = `<div class="point-row">
            <button class="point-complete-btn" data-id="${item.id}" aria-label="Complete ${item.title}"></button>
            <div class="point-content">
                <span>${item.title}</span>
                <p style="color: ${color};" class="content-text">${formatShortDate(item.date)}</p>
            </div>
        </div>
        <button class="point-delete-btn" data-id="${item.id}"><img class="ico" src="assets/icons/trash.svg" alt="trash"></button>`;
        itemContainer.appendChild(point);
    });
}
       
if (syncForm) {
    syncForm.addEventListener("submit", async (event) => { 
        
       
        console.log("Form submitted");
        const formData = new FormData(syncForm);
        const title = formData.get("title");
        const date = formData.get("date");
        const parent = formData.get("parent")
        console.log("Form read: ", title, date, parent);
        if (!title || !parent) { return; }
    
        if (editingSyncItemId) {
            await updateSyncs(editingSyncItemId, title, date);
            editingSyncItemId = null;
        } else {
            await createSyncs(title, date, parent);
        }
    
        await renderSyncedLists();
    });
}

if (createSyncItem) {
    createSyncItem.addEventListener("click", async () => {
        editingLocalId = null;
        opensyncItemCreateDialog();
    });
}
if (SyncButton) {
    SyncButton.addEventListener("click", async () => {
        editingSyncItemId = null;
        opensyncItemCreateDialog();
    });
}

async function SyncItemHandeler() {
    const mainContainer = document.getElementById("main");
    if (!mainContainer) return;

    mainContainer.addEventListener("click", async (event) => {
        const container = event.target.closest(".syncItemContainer");
        if (!container) return;

        console.log("Sync container clicked");

        const completeButton = event.target.closest(".point-complete-btn");
 
    if (completeButton) {
        const id = completeButton.dataset.id;
 
        // Let the check land visually before the row disappears.
        completeButton.classList.add("checked");
        await new Promise(resolve => setTimeout(resolve, 360));
 
        

        const result = await completeSync(id);
        console.log("Completed:", id, result);
 
        await renderSyncs();
        
        return;
    }

        const button = event.target.closest(".point-delete-btn");

        if (button) {
            const id = button.dataset.id;

            await deleteSyncs(id);
            await renderSyncs();
            return;
        }

        const point = event.target.closest(".point");
        if (!point) return;

        const syncItem = await getSync(point.querySelector(".point-delete-btn").dataset.id);
        if (!syncItem) return;

        editingSyncItemId = syncItem.id;
        syncForm.querySelector('[name="title"]').value = syncItem.title;
        syncForm.querySelector('[name="date"]').value = syncItem.date;
        opensyncItemCreateDialog(syncItem.listId);
    });
}

async function refresh(code) {
    try {
        await sync(code)
    } catch (err) {
        console.error(err)
    }
    await renderSyncedLists()
}

navigator.serviceWorker.addEventListener('message', async (event) => {
  if (event.data?.type === 'notification-click') {
    const id = event.data.id
    if (!id) {
      console.error("Notification click message did not include an item ID", event.data)
      return
    }

    let item = await getLocal(id);
    let isSyncItem = false;
    if (!item) {
        item = await getSync(id);
        isSyncItem = true;
    }

    if (!item) {
      console.error("Could not find item for notification", id)
      return
    }

    $("taskInfo").querySelector('span').textContent = item.title
    $("taskInfo").querySelector('p').textContent = item.date || item.dueAt || ""

    const completeButton = $('taskInfo').querySelector('.point-complete-btn');
    completeButton.onclick = async () => {
      completeButton.classList.add("checked");
      await new Promise(resolve => setTimeout(resolve, 360));

      const result = isSyncItem
        ? await completeSync(item.id)
        : await completeLocal(item.id);
      if (!result) {
        console.error("Could not complete notification task", item.id);
        return;
      }

      if (isSyncItem) {
        await renderSyncs();
      } else {
        await renderLocals();
      }
      $("taskInfo").close();
    };

    $("taskInfo").showModal()
  }
});


$("taskInfo").addEventListener("click", (event) => {
  if (event.target === $("taskInfo")) {
    $("taskInfo").close();
  }
})

if (localContainer) renderLocals()
if ($('main')) renderSyncedLists()
SyncItemHandeler()
SyncListHandeler()
refresh()
window.addEventListener("online", () => refresh())
setInterval(() => { if (!document.hidden) refresh(); }, 30_000);
