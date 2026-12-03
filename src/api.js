const API_BASE_URL = "https://music-api-alpha-woad.vercel.app";
const TRENDING_API_URL = "https://music-api-alpha-woad.vercel.app/modules?songs";

const decodeHtml = (html) => {
    if (!html) return "";
    const txt = document.createElement("textarea");
    txt.innerHTML = html;
    return txt.value;
};

const formatDuration = (iSeconds) => {
    const secs = Number(iSeconds) || 0;
    const min = Math.floor(secs / 60);
    const sec = String(Math.floor(secs % 60)).padStart(2, '0');
    return `${min}:${sec}`;
};

// Pick highest-quality image / audio from {quality, link} arrays
const pickBest = (arr) => {
    if (!Array.isArray(arr) || arr.length === 0) return null;
    // Highest quality is usually the last element; fall back to last valid
    const last = arr[arr.length - 1];
    return last?.link || last?.url || null;
};

const formatSongData = (song) => {
    if (!song) return null;

    const audio = pickBest(song.downloadUrl);
    if (!audio) return null;

    // album may be an object OR a plain string depending on endpoint
    let author = "";
    if (song.album && typeof song.album === "object") {
        author = song.album.name || "";
    } else if (typeof song.album === "string") {
        author = song.album;
    } else if (song.primaryArtists) {
        author = song.primaryArtists;
    }

    return {
        id: song.id,
        name: decodeHtml(song.name),
        author: decodeHtml(author),
        img: pickBest(song.image) || "",
        audio,
        duration: formatDuration(song.duration),
    };
};

export const searchSong = async (query) => {
    const response = await fetch(`${API_BASE_URL}/search/songs?query=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error("Network response was not ok");
    const data = await response.json();
    // search endpoint: data.data.results
    return data?.data?.results ?? [];
};

export const getSongSuggestions = async (songId) => {
    const response = await fetch(`${API_BASE_URL}/songs/${songId}/suggestions`);
    if (!response.ok) throw new Error("Failed to fetch suggestions");
    const data = await response.json();
    return data?.data ?? [];
};

export const getPlaylist = async (playlistId) => {
    const response = await fetch(`${API_BASE_URL}/playlists?id=${playlistId}`);
    if (!response.ok) throw new Error("Failed to fetch playlist");
    const data = await response.json();
    // playlist endpoint: data.data.songs
    return data?.data?.songs ?? [];
};

export const getTrendingData = async (language) => {
    const response = await fetch(`${TRENDING_API_URL}&language=${language}`);
    if (!response.ok) throw new Error("Failed to fetch trending data");
    const data = await response.json();
    // trending endpoint: data.data.playlists (a list of playlists)
    return data?.data?.playlists ?? [];
};

export const getSongAndSuggestionsList = async (query) => {
    const searchResults = await searchSong(query);
    if (!searchResults.length) return [];

    const mainSong = searchResults[0];
    const suggestions = await getSongSuggestions(mainSong.id);

    const fullList = [mainSong, ...suggestions.filter(s => s.id !== mainSong.id)];
    return fullList.map(formatSongData).filter(Boolean);
};

export const getPlaylistSongs = async (playlistId) => {
    const songs = await getPlaylist(playlistId);
    return songs.map(formatSongData).filter(Boolean);
};
