import React, { useEffect, useState } from "react";
import {
  SafeAreaView, View, Text, TextInput, ScrollView, Pressable,
  StyleSheet, StatusBar, Image, ActivityIndicator, Keyboard, Alert, Linking,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from "expo-audio";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import { AudiusTrack, formatDuration, getArtworkUrl, getTrackDownloadUrl, getTrackStreamUrl, getTrendingTracks, searchTracks } from "./src/audius";

const C = { bg: "#090910", panel: "#151522", purple: "#8B5CF6", orange: "#FF7A32", text: "#F7F5FF", muted: "#9895A8" };
const categories = ["Afrobeats", "Gospel", "Hip-hop", "R&B", "Pop"];

export default function App() {
  const [tab, setTab] = useState("Home");
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<AudiusTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<AudiusTrack | null>(null);
  const [downloadedTracks, setDownloadedTracks] = useState<AudiusTrack[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const loadDownloaded = async () => {
    try { const raw = await AsyncStorage.getItem("rockit.downloads.v1"); setDownloadedTracks(raw ? JSON.parse(raw) as AudiusTrack[] : []); }
    catch { setDownloadedTracks([]); }
  };
  const persistDownloads = async (items: AudiusTrack[]) => { setDownloadedTracks(items); await AsyncStorage.setItem("rockit.downloads.v1", JSON.stringify(items)); };
  const downloadTrack = async (track: AudiusTrack) => {
    if (track.is_downloadable !== true) { Alert.alert("Download unavailable", "The artist has not enabled downloads for this track."); return; }
    if (downloadedTracks.some(item => item.id === track.id)) { Alert.alert("Already downloaded", "This track is already in your offline Library."); return; }
    if (!FileSystem.documentDirectory) { Alert.alert("Storage unavailable", "ROCK IT cannot access app storage."); return; }
    setDownloadingId(track.id);
    try {
      const result = await FileSystem.downloadAsync(getTrackDownloadUrl(track.id, track.title), FileSystem.documentDirectory + track.id + ".mp3");
      if (result.status < 200 || result.status >= 300) throw new Error("The music provider rejected this download.");
      await persistDownloads([{ ...track, localUri: result.uri }, ...downloadedTracks]);
      Alert.alert("Download complete", track.title + " is saved for offline listening.");
    } catch (error) { Alert.alert("Download failed", error instanceof Error ? error.message : "Check your connection and try again."); }
    finally { setDownloadingId(null); }
  };
  const removeDownload = (track: AudiusTrack) => Alert.alert("Remove download?", "Remove " + track.title + "?", [
    { text: "Cancel", style: "cancel" },
    { text: "Remove", style: "destructive", onPress: async () => {
      if (track.localUri) await FileSystem.deleteAsync(track.localUri, { idempotent: true }).catch(() => {});
      await persistDownloads(downloadedTracks.filter(item => item.id !== track.id));
    } },
  ]);
  const player = useAudioPlayer(null, { updateInterval: 1000 });
  const playback = useAudioPlayerStatus(player);

  const loadTrending = async () => {
    setLoading(true); setError(""); setHasSearched(false);
    try { setTracks(await getTrendingTracks()); }
    catch (e) { setError(e instanceof Error ? e.message : "Couldn't load music. Check your connection."); }
    finally { setLoading(false); }
  };

  const openYouTubeMusicSearch = async () => {
    const clean = query.trim();
    if (!clean) { Alert.alert("Search for music", "Enter a song, artist or album first."); return; }
    const url = `https://music.youtube.com/search?q=${encodeURIComponent(clean)}`;
    try { await Linking.openURL(url); }
    catch { Alert.alert("Could not open YouTube Music", "Please install YouTube Music or try again in your browser."); }
  };

  const runSearch = async (term = query) => {
    const clean = term.trim();
    if (!clean) { setError("Type a song, artist or keyword to search."); return; }
    Keyboard.dismiss(); setTab("Search"); setLoading(true); setError(""); setHasSearched(true);
    try { setTracks(await searchTracks(clean)); }
    catch (e) { setTracks([]); setError(e instanceof Error ? e.message : "Search failed. Please try again."); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    loadTrending();
    loadDownloaded();
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" }).catch(() => {});
  }, []);

  const playTrack = (track: AudiusTrack) => {
    setSelectedTrack(track);
    player.replace({ uri: track.localUri || getTrackStreamUrl(track.id) });
    player.play();
    player.setActiveForLockScreen(true, { title: track.title, artist: track.user?.name || "Audius artist", artworkUrl: getArtworkUrl(track) });
  };

  const togglePlayback = () => {
    if (!selectedTrack) return;
    if (playback.playing) player.pause(); else player.play();
  };

  const TrackRow = ({ track }: { track: AudiusTrack }) => {
    const artwork = getArtworkUrl(track);
    return (
      <Pressable onPress={() => playTrack(track)} style={styles.trackRow}>
        {artwork ? <Image source={{ uri: artwork }} style={styles.artwork} /> : <View style={[styles.artwork, styles.artFallback]}><Text style={styles.artFallbackText}>♫</Text></View>}
        <View style={styles.trackInfo}>
          <Text numberOfLines={1} style={styles.trackTitle}>{track.title || "Untitled track"}</Text>
          <Text numberOfLines={1} style={styles.trackArtist}>{track.user?.name || "Unknown artist"} · {formatDuration(track.duration)}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Download track" onPress={() => downloadTrack(track)} disabled={downloadingId === track.id} hitSlop={10} style={styles.downloadButton}><Text style={styles.downloadText}>{downloadingId === track.id ? "…" : downloadedTracks.some(item => item.id === track.id) ? "✓" : "↓"}</Text></Pressable>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <View style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <View><Text style={styles.brand}>ROCK <Text style={styles.brandAccent}>IT.</Text></Text><Text style={styles.tagline}>YOUR SOUND. YOUR WORLD.</Text></View>
            <View style={styles.avatar}><Text style={styles.avatarText}>♫</Text></View>
          </View>

          {tab === "Home" && <>
            <LinearGradient colors={["#39216B", "#171326", "#17131F"]} style={styles.hero}>
              <Text style={styles.eyebrow}>MADE FOR YOUR MOMENT</Text>
              <Text style={styles.heroTitle}>Find your{"\n"}next favourite.</Text>
              <Text style={styles.heroCopy}>Discover fresh sounds from Africa and beyond.</Text>
              <Pressable style={styles.heroButton} onPress={() => setTab("Search")}><Text style={styles.heroButtonText}>EXPLORE MUSIC  →</Text></Pressable>
              <Text style={styles.musicNote}>♫</Text>
            </LinearGradient>
          </>}

          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput value={query} onChangeText={setQuery} placeholder="Search songs, artists, albums..." placeholderTextColor={C.muted} style={styles.searchInput} returnKeyType="search" onSubmitEditing={() => runSearch()} />
            <Pressable onPress={() => runSearch()} style={styles.searchButton}><Text style={styles.searchButtonText}>GO</Text></Pressable>
          </View>

          <Pressable onPress={openYouTubeMusicSearch} style={styles.youtubeSearchButton}>
            <Text style={styles.youtubeSearchText}>♫  SEARCH YOUTUBE MUSIC  ↗</Text>
          </Pressable>

          {tab === "Home" && <>
            <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Browse genres</Text></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {categories.map((category, index) => <Pressable key={category} onPress={() => { setQuery(category); runSearch(category); }} style={[styles.chip, index === 0 && styles.chipActive]}><Text style={[styles.chipText, index === 0 && styles.chipTextActive]}>{category}</Text></Pressable>)}
            </ScrollView>
          </>}

          {tab === "Library" ? <>
            <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Your offline Library</Text><Pressable onPress={loadDownloaded}><Text style={styles.seeAll}>REFRESH</Text></Pressable></View>
            {downloadedTracks.length > 0 ? <View style={styles.trackList}>{downloadedTracks.map(track => (
              <View key={track.id} style={styles.trackRow}>
                <Pressable onPress={() => playTrack(track)} style={styles.libraryPlay}>
                  {getArtworkUrl(track) ? <Image source={{ uri: getArtworkUrl(track) }} style={styles.artwork} /> : <View style={[styles.artwork, styles.artFallback]}><Text style={styles.artFallbackText}>♫</Text></View>}
                  <View style={styles.trackInfo}><Text numberOfLines={1} style={styles.trackTitle}>{track.title}</Text><Text numberOfLines={1} style={styles.trackArtist}>{track.user?.name || "Audius artist"} · Offline ready</Text></View>
                </Pressable>
                <Pressable onPress={() => removeDownload(track)} hitSlop={10}><Text style={styles.downloadText}>×</Text></Pressable>
              </View>
            ))}</View> : <View style={styles.emptyCard}><Text style={styles.emptyIcon}>♫</Text><Text style={styles.emptyTitle}>Your Library is empty</Text><Text style={styles.emptyCopy}>Tracks that allow downloads will appear here for offline listening.</Text><Pressable style={styles.retryButton} onPress={() => setTab("Home")}><Text style={styles.retryText}>EXPLORE MUSIC</Text></Pressable></View>}
          </> : <>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>{tab === "Search" ? (hasSearched ? "Search results" : "Find your sound") : "Trending on Audius"}</Text>
            <Pressable onPress={loadTrending}><Text style={styles.seeAll}>REFRESH</Text></Pressable>
          </View>

          {loading ? <View style={styles.statusBox}><ActivityIndicator color={C.orange} size="large" /><Text style={styles.statusText}>Finding your sound...</Text></View>
            : error ? <View style={styles.statusBox}><Text style={styles.errorText}>{error}</Text><Pressable style={styles.retryButton} onPress={() => hasSearched ? runSearch() : loadTrending()}><Text style={styles.retryText}>TRY AGAIN</Text></Pressable></View>
            : tracks.length > 0 ? <View style={styles.trackList}>{tracks.map(track => <TrackRow key={track.id} track={track} />)}</View>
            : <View style={styles.emptyCard}><Text style={styles.emptyIcon}>♫</Text><Text style={styles.emptyTitle}>{hasSearched ? "No tracks found" : "Your next favourite starts here"}</Text><Text style={styles.emptyCopy}>{hasSearched ? "Try another song or artist name." : "Trending music will appear here when available."}</Text></View>}

          </>}
          <Text style={styles.sourceNote}>Music discovery powered by Audius. Availability and download rights vary by track.</Text>
        </ScrollView>

        <View style={styles.player}>
          {selectedTrack && getArtworkUrl(selectedTrack) ? <Image source={{ uri: getArtworkUrl(selectedTrack) }} style={styles.playerArt} /> : <View style={styles.playerArt}><Text style={styles.playerArtText}>♫</Text></View>}
          <View style={styles.playerInfo}>
            <Text numberOfLines={1} style={styles.playerTitle}>{selectedTrack?.title || "ROCK IT player"}</Text>
            <Text numberOfLines={1} style={styles.playerSub}>{selectedTrack ? `${selectedTrack.user?.name || "Audius artist"} · ${formatDuration(playback.currentTime)} / ${formatDuration(playback.duration)}` : "Tap a song to start listening"}</Text>
          </View>
          <Pressable accessibilityLabel={playback.playing ? "Pause" : "Play"} onPress={togglePlayback} disabled={!selectedTrack}>
            <Text style={styles.playerControl}>{playback.playing ? "Ⅱ" : "▶"}</Text>
          </Pressable>
        </View>
        <View style={styles.nav}>
          {["Home", "Search", "Library"].map(item => <Pressable key={item} onPress={() => setTab(item)} style={styles.navItem}>
            <Text style={[styles.navIcon, tab === item && styles.navSelected]}>{item === "Home" ? "⌂" : item === "Search" ? "⌕" : "▤"}</Text>
            <Text style={[styles.navLabel, tab === item && styles.navSelected]}>{item}</Text>
          </Pressable>)}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg }, container: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 18 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 24 },
  brand: { color: C.text, fontSize: 28, fontWeight: "900", letterSpacing: 1.5 }, brandAccent: { color: C.orange },
  tagline: { color: C.muted, fontSize: 9, letterSpacing: 2.2, marginTop: 2 },
  avatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: C.panel, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#29263A" },
  avatarText: { color: C.orange, fontSize: 24 },
  hero: { minHeight: 220, borderRadius: 25, padding: 22, overflow: "hidden", marginBottom: 22 },
  eyebrow: { color: "#D2BFFF", fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  heroTitle: { color: C.text, fontSize: 34, lineHeight: 38, fontWeight: "900", marginTop: 12 },
  heroCopy: { color: "#C7C1D7", fontSize: 13, marginTop: 8, maxWidth: 235 },
  heroButton: { backgroundColor: C.orange, alignSelf: "flex-start", paddingHorizontal: 16, paddingVertical: 11, borderRadius: 12, marginTop: 17 },
  heroButtonText: { color: "#170D0A", fontSize: 10, fontWeight: "900", letterSpacing: 0.7 },
  musicNote: { position: "absolute", right: 20, top: 45, fontSize: 100, color: "rgba(255,255,255,0.09)" },
  searchBox: { flexDirection: "row", alignItems: "center", backgroundColor: C.panel, borderRadius: 15, paddingHorizontal: 15, height: 54, borderWidth: 1, borderColor: "#242235" },
  searchIcon: { color: C.muted, fontSize: 25, marginRight: 10 }, searchInput: { flex: 1, color: C.text, fontSize: 13 },
  searchButton: { backgroundColor: C.purple, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 9 }, searchButtonText: { color: "#FFF", fontSize: 11, fontWeight: "900" },
  youtubeSearchButton: { marginTop: 10, backgroundColor: "#242235", borderWidth: 1, borderColor: "#44366B", borderRadius: 12, paddingVertical: 12, alignItems: "center" }, youtubeSearchText: { color: "#D7C6FF", fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 27, marginBottom: 14 },
  sectionTitle: { color: C.text, fontSize: 17, fontWeight: "800" }, seeAll: { color: C.orange, fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  chips: { gap: 9, paddingRight: 12 }, chip: { borderRadius: 20, borderWidth: 1, borderColor: "#302D40", paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.panel },
  chipActive: { backgroundColor: "#39216B", borderColor: C.purple }, chipText: { color: C.muted, fontSize: 12, fontWeight: "700" }, chipTextActive: { color: "#FFF" },
  trackList: { backgroundColor: C.panel, borderRadius: 18, paddingHorizontal: 12, borderWidth: 1, borderColor: "#242235" },
  trackRow: { flexDirection: "row", alignItems: "center", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "#292638" },
  artwork: { width: 52, height: 52, borderRadius: 10, backgroundColor: "#30234A" }, artFallback: { alignItems: "center", justifyContent: "center" },
  artFallbackText: { color: C.orange, fontSize: 25 }, trackInfo: { flex: 1, marginLeft: 12, marginRight: 8 },
  trackTitle: { color: C.text, fontSize: 13, fontWeight: "800" }, trackArtist: { color: C.muted, fontSize: 10, marginTop: 5 }, downloadButton: { minWidth: 34, height: 34, borderRadius: 10, backgroundColor: "#30234A", alignItems: "center", justifyContent: "center" },
  downloadText: { color: C.orange, fontSize: 21, fontWeight: "900", paddingHorizontal: 7 },
  libraryPlay: { flex: 1, flexDirection: "row", alignItems: "center" },
  statusBox: { minHeight: 130, backgroundColor: C.panel, borderRadius: 18, alignItems: "center", justifyContent: "center", padding: 20 },
  statusText: { color: C.muted, fontSize: 12, marginTop: 12 }, errorText: { color: "#FF9A8D", fontSize: 12, textAlign: "center" },
  retryButton: { backgroundColor: "#39216B", borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10, marginTop: 14 }, retryText: { color: "#FFF", fontSize: 10, fontWeight: "900" },
  emptyCard: { backgroundColor: C.panel, borderRadius: 18, padding: 20, borderWidth: 1, borderColor: "#242235", alignItems: "center" },
  emptyIcon: { color: C.orange, fontSize: 34 }, emptyTitle: { color: C.text, fontSize: 14, fontWeight: "800", marginTop: 8 },
  emptyCopy: { color: C.muted, fontSize: 11, textAlign: "center", lineHeight: 17, marginTop: 7 },
  sourceNote: { color: "#777386", fontSize: 9, textAlign: "center", marginTop: 16, marginBottom: 4 },
  player: { marginHorizontal: 14, marginBottom: 8, backgroundColor: "#211C32", borderRadius: 15, padding: 10, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#3A2B59" },
  playerArt: { width: 38, height: 38, borderRadius: 10, backgroundColor: "#54358B", alignItems: "center", justifyContent: "center" },
  playerArtText: { color: "#FFF", fontSize: 23 }, playerInfo: { flex: 1, marginLeft: 10 },
  playerTitle: { color: C.text, fontSize: 11, fontWeight: "800" }, playerSub: { color: C.muted, fontSize: 9, marginTop: 3 },
  playerControl: { color: C.orange, fontSize: 19, paddingHorizontal: 8 },
  nav: { height: 62, flexDirection: "row", justifyContent: "space-around", alignItems: "center", borderTopWidth: 1, borderTopColor: "#211F2D", backgroundColor: "#0D0C14" },
  navItem: { alignItems: "center", justifyContent: "center", minWidth: 70 }, navIcon: { color: C.muted, fontSize: 20 },
  navLabel: { color: C.muted, fontSize: 9, marginTop: 2 }, navSelected: { color: C.orange, fontWeight: "900" },
});