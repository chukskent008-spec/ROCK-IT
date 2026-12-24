import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const COLORS = {
  bg: "#090910",
  panel: "#151522",
  purple: "#8B5CF6",
  orange: "#FF7A32",
  text: "#F7F5FF",
  muted: "#9895A8",
};

const categories = ["Afrobeats", "Gospel", "Hip-hop", "R&B", "Pop"];

export default function App() {
  const [tab, setTab] = useState("Home");
  const [query, setQuery] = useState("");

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <View style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <View>
              <Text style={styles.brand}>ROCK <Text style={styles.brandAccent}>IT.</Text></Text>
              <Text style={styles.tagline}>YOUR SOUND. YOUR WORLD.</Text>
            </View>
            <View style={styles.avatar}><Text style={styles.avatarText}>♫</Text></View>
          </View>

          <LinearGradient colors={["#39216B", "#171326", "#17131F"]} style={styles.hero}>
            <Text style={styles.eyebrow}>MADE FOR YOUR MOMENT</Text>
            <Text style={styles.heroTitle}>Find your{ "\n" }next favourite.</Text>
            <Text style={styles.heroCopy}>Discover fresh sounds from Africa and beyond.</Text>
            <Pressable style={styles.heroButton} onPress={() => setTab("Search")}>
              <Text style={styles.heroButtonText}>EXPLORE MUSIC  →</Text>
            </Pressable>
            <Text style={styles.musicNote}>♫</Text>
          </LinearGradient>

          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search songs, artists, albums..."
              placeholderTextColor={COLORS.muted}
              style={styles.searchInput}
              returnKeyType="search"
              onSubmitEditing={() => setTab("Search")}
            />
          </View>

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Browse genres</Text>
            <Text style={styles.seeAll}>SEE ALL</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {categories.map((category, index) => (
              <Pressable key={category} style={[styles.chip, index === 0 && styles.chipActive]}>
                <Text style={[styles.chipText, index === 0 && styles.chipTextActive]}>{category}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Made for discovery</Text>
            <Text style={styles.seeAll}>COMING UP</Text>
          </View>
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>♫</Text>
            <Text style={styles.emptyTitle}>Your next favourite starts here</Text>
            <Text style={styles.emptyCopy}>Music results and playable tracks will appear here as we connect licensed music sources.</Text>
          </View>
        </ScrollView>

        <View style={styles.player}>
          <View style={styles.playerArt}><Text style={styles.playerArtText}>♫</Text></View>
          <View style={styles.playerInfo}>
            <Text style={styles.playerTitle}>Ready when you are</Text>
            <Text style={styles.playerSub}>Choose a track to start listening</Text>
          </View>
          <Text style={styles.playerControl}>▶</Text>
        </View>

        <View style={styles.nav}>
          {["Home", "Search", "Library"].map((item) => (
            <Pressable key={item} onPress={() => setTab(item)} style={styles.navItem}>
              <Text style={[styles.navIcon, tab === item && styles.navSelected]}>{item === "Home" ? "⌂" : item === "Search" ? "⌕" : "▤"}</Text>
              <Text style={[styles.navLabel, tab === item && styles.navSelected]}>{item}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 18 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 24 },
  brand: { color: COLORS.text, fontSize: 28, fontWeight: "900", letterSpacing: 1.5 },
  brandAccent: { color: COLORS.orange },
  tagline: { color: COLORS.muted, fontSize: 9, letterSpacing: 2.2, marginTop: 2 },
  avatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: COLORS.panel, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#29263A" },
  avatarText: { color: COLORS.orange, fontSize: 24 },
  hero: { minHeight: 220, borderRadius: 25, padding: 22, overflow: "hidden", marginBottom: 22 },
  eyebrow: { color: "#D2BFFF", fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  heroTitle: { color: COLORS.text, fontSize: 34, lineHeight: 38, fontWeight: "900", marginTop: 12 },
  heroCopy: { color: "#C7C1D7", fontSize: 13, marginTop: 8, maxWidth: 235 },
  heroButton: { backgroundColor: COLORS.orange, alignSelf: "flex-start", paddingHorizontal: 16, paddingVertical: 11, borderRadius: 12, marginTop: 17 },
  heroButtonText: { color: "#170D0A", fontSize: 10, fontWeight: "900", letterSpacing: 0.7 },
  musicNote: { position: "absolute", right: 20, top: 45, fontSize: 100, color: "rgba(255,255,255,0.09)" },
  searchBox: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.panel, borderRadius: 15, paddingHorizontal: 15, height: 54, borderWidth: 1, borderColor: "#242235" },
  searchIcon: { color: COLORS.muted, fontSize: 25, marginRight: 10 },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 13 },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 27, marginBottom: 14 },
  sectionTitle: { color: COLORS.text, fontSize: 17, fontWeight: "800" },
  seeAll: { color: COLORS.orange, fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  chips: { gap: 9, paddingRight: 12 },
  chip: { borderRadius: 20, borderWidth: 1, borderColor: "#302D40", paddingHorizontal: 16, paddingVertical: 10, backgroundColor: COLORS.panel },
  chipActive: { backgroundColor: "#39216B", borderColor: COLORS.purple },
  chipText: { color: COLORS.muted, fontSize: 12, fontWeight: "700" },
  chipTextActive: { color: "#FFFFFF" },
  emptyCard: { backgroundColor: COLORS.panel, borderRadius: 18, padding: 20, borderWidth: 1, borderColor: "#242235", alignItems: "center" },
  emptyIcon: { color: COLORS.orange, fontSize: 34 },
  emptyTitle: { color: COLORS.text, fontSize: 14, fontWeight: "800", marginTop: 8 },
  emptyCopy: { color: COLORS.muted, fontSize: 11, textAlign: "center", lineHeight: 17, marginTop: 7 },
  player: { marginHorizontal: 14, marginBottom: 8, backgroundColor: "#211C32", borderRadius: 15, padding: 10, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#3A2B59" },
  playerArt: { width: 38, height: 38, borderRadius: 10, backgroundColor: "#54358B", alignItems: "center", justifyContent: "center" },
  playerArtText: { color: "#FFFFFF", fontSize: 23 },
  playerInfo: { flex: 1, marginLeft: 10 },
  playerTitle: { color: COLORS.text, fontSize: 11, fontWeight: "800" },
  playerSub: { color: COLORS.muted, fontSize: 9, marginTop: 3 },
  playerControl: { color: COLORS.orange, fontSize: 19, paddingHorizontal: 8 },
  nav: { height: 62, flexDirection: "row", justifyContent: "space-around", alignItems: "center", borderTopWidth: 1, borderTopColor: "#211F2D", backgroundColor: "#0D0C14" },
  navItem: { alignItems: "center", justifyContent: "center", minWidth: 70 },
  navIcon: { color: COLORS.muted, fontSize: 20 },
  navLabel: { color: COLORS.muted, fontSize: 9, marginTop: 2 },
  navSelected: { color: COLORS.orange, fontWeight: "900" },
});