"""YouTube IFrame Player API integration with inline embeds close to titles, progress tracking & fallback."""

let ytApiReady = false;
let modalPlayer = null;
let modalPollTimer = null;
let activeModalVideoId = null;
const inlinePlayers = {};
const inlinePollers = {};

window.onYouTubeIframeAPIReady = function () {
    ytApiReady = true;
    initInlinePlayers();
};

function persistWatchProgress(videoDbId, pct, seconds, isCompleted = null) {
    if (!videoDbId) return;
    const body = { watch_progress: pct, watched_seconds: Math.floor(seconds || 0) };
    if (isCompleted !== null) body.is_completed = isCompleted;

    fetch(`/api/videos/${videoDbId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    }).catch(() => {});

    const bar = document.getElementById(`videoProgressBar-${videoDbId}`);
    const lbl = document.getElementById(`videoPctLabel-${videoDbId}`);
    if (bar) bar.style.width = `${pct}%`;
    if (lbl) lbl.textContent = `${pct}%`;
}

function buildEmbedIframeFallback(el) {
    const youtubeId = el.dataset.youtubeId;
    const playlistId = el.dataset.playlistId;
    if (!youtubeId && !playlistId) return;
    const src = playlistId && !youtubeId
        ? `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(playlistId)}`
        : `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}${playlistId ? `?list=${encodeURIComponent(playlistId)}` : ""}`;
    el.innerHTML = `<iframe src="${src}" title="Official YouTube Player" allowfullscreen allow="autoplay; encrypted-media"></iframe>`;
}

function initInlinePlayers() {
    const elements = document.querySelectorAll(".inline-yt-player");
    if (!elements.length) return;

    if (!ytApiReady || typeof YT === "undefined" || !YT.Player) {
        elements.forEach((el) => buildEmbedIframeFallback(el));
        return;
    }

    elements.forEach((el) => {
        const videoDbId = el.dataset.videoDbId;
        const youtubeId = el.dataset.youtubeId;
        const playlistId = el.dataset.playlistId;
        if ((!youtubeId && !playlistId) || inlinePlayers[videoDbId]) return;

        const playerVars = { rel: 0, modestbranding: 1, origin: window.location.origin };
        if (playlistId) {
            playerVars.listType = "playlist";
            playerVars.list = playlistId;
        }

        const playerConfig = {
            playerVars,
            events: {
                onStateChange: (event) => {
                    if (event.data === YT.PlayerState.PLAYING) {
                        clearInterval(inlinePollers[videoDbId]);
                        inlinePollers[videoDbId] = setInterval(() => {
                            const p = inlinePlayers[videoDbId];
                            if (!p || typeof p.getDuration !== "function") return;
                            const dur = p.getDuration();
                            const cur = p.getCurrentTime();
                            if (dur > 0) {
                                const pct = Math.min(100, Math.round((cur / dur) * 100));
                                persistWatchProgress(videoDbId, pct, cur);
                            }
                        }, 5000);
                    } else if (event.data === YT.PlayerState.ENDED) {
                        clearInterval(inlinePollers[videoDbId]);
                        persistWatchProgress(videoDbId, 100, 0, true);
                    } else if (event.data === YT.PlayerState.PAUSED) {
                        clearInterval(inlinePollers[videoDbId]);
                    }
                },
                onError: () => {
                    const fallback = document.getElementById(`inlineFallback-${videoDbId}`);
                    if (fallback) fallback.classList.remove("d-none");
                },
            },
        };
        if (youtubeId) playerConfig.videoId = youtubeId;
        inlinePlayers[videoDbId] = new YT.Player(el.id, playerConfig);
    });
}

function showModalFallback() {
    document.getElementById("modalPlayerWrapper")?.classList.add("d-none");
    document.getElementById("modalEmbedFallback")?.classList.remove("d-none");
}

function resetModalPlayerView() {
    document.getElementById("modalPlayerWrapper")?.classList.remove("d-none");
    document.getElementById("modalEmbedFallback")?.classList.add("d-none");
}

document.addEventListener("DOMContentLoaded", () => {
    // If YouTube IFrame API script is delayed or blocked, render standard YouTube embeds after 2s
    setTimeout(() => {
        if (!ytApiReady) initInlinePlayers();
    }, 2000);

    const modalEl = document.getElementById("videoPlayerModal");
    if (!modalEl) return;
    const bsModal = new bootstrap.Modal(modalEl);

    document.querySelectorAll(".open-player-modal-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const videoDbId = btn.dataset.videoId;
            const title = btn.dataset.title;
            const channel = btn.dataset.channel;
            const youtubeId = btn.dataset.youtubeId;
            const playlistId = btn.dataset.playlistId;
            const url = btn.dataset.url;
            const progress = parseInt(btn.dataset.progress || "0", 10);
            const embeddable = btn.dataset.embeddable !== "false";

            activeModalVideoId = videoDbId;
            document.getElementById("modalVideoTitle").textContent = title;
            document.getElementById("modalVideoMeta").textContent = channel;
            document.getElementById("modalExternalYtBtn").href = url;
            document.getElementById("modalFallbackLink").href = url;
            document.getElementById("modalWatchBar").style.width = `${progress}%`;
            document.getElementById("modalWatchPct").textContent = `${progress}%`;

            resetModalPlayerView();
            bsModal.show();

            if (!embeddable || (!youtubeId && !playlistId)) {
                showModalFallback();
                return;
            }

            if (modalPlayer && typeof modalPlayer.destroy === "function") {
                modalPlayer.destroy();
                modalPlayer = null;
            }
            const container = document.getElementById("modalPlayerWrapper");
            container.innerHTML = '<div id="modalYtPlayer"></div>';

            if (!ytApiReady || typeof YT === "undefined" || !YT.Player) {
                const src = playlistId && !youtubeId
                    ? `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(playlistId)}`
                    : `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}${playlistId ? `?list=${encodeURIComponent(playlistId)}` : ""}`;
                container.innerHTML = `<iframe src="${src}" title="${title}" allowfullscreen allow="autoplay; encrypted-media"></iframe>`;
                return;
            }

            const playerVars = { autoplay: 1, rel: 0, modestbranding: 1, origin: window.location.origin };
            if (playlistId) {
                playerVars.listType = "playlist";
                playerVars.list = playlistId;
            }
            const cfg = {
                playerVars,
                events: {
                    onStateChange: (ev) => {
                        if (ev.data === YT.PlayerState.PLAYING) {
                            clearInterval(modalPollTimer);
                            modalPollTimer = setInterval(() => {
                                if (!modalPlayer || typeof modalPlayer.getDuration !== "function") return;
                                const dur = modalPlayer.getDuration();
                                const cur = modalPlayer.getCurrentTime();
                                if (dur > 0) {
                                    const pct = Math.min(100, Math.round((cur / dur) * 100));
                                    document.getElementById("modalWatchBar").style.width = `${pct}%`;
                                    document.getElementById("modalWatchPct").textContent = `${pct}%`;
                                    persistWatchProgress(activeModalVideoId, pct, cur);
                                }
                            }, 5000);
                        } else if (ev.data === YT.PlayerState.ENDED) {
                            clearInterval(modalPollTimer);
                            document.getElementById("modalWatchBar").style.width = "100%";
                            document.getElementById("modalWatchPct").textContent = "100%";
                            persistWatchProgress(activeModalVideoId, 100, 0, true);
                        }
                    },
                    onError: () => showModalFallback(),
                },
            };
            if (youtubeId) cfg.videoId = youtubeId;
            modalPlayer = new YT.Player("modalYtPlayer", cfg);
        });
    });

    document.getElementById("modalMarkCompleteBtn")?.addEventListener("click", () => {
        if (!activeModalVideoId) return;
        document.getElementById("modalWatchBar").style.width = "100%";
        document.getElementById("modalWatchPct").textContent = "100%";
        persistWatchProgress(activeModalVideoId, 100, 0, true);
    });

    modalEl.addEventListener("hidden.bs.modal", () => {
        clearInterval(modalPollTimer);
        if (modalPlayer && typeof modalPlayer.stopVideo === "function") {
            modalPlayer.stopVideo();
        }
    });
});
