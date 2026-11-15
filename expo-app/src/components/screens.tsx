import React, { useState } from "react";
import {
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { signOut } from "firebase/auth";
import { auth, baseUrl } from "../lib/api";
import type { Business, Lead } from "../lib/types";
import { useWorkspace } from "./workspace";
import { Feedback } from "./auth";
import { Button, Chips, Field, Loading, s } from "./ui";
const categories = [
  ["restaurant", "Restaurants"],
  ["cafe", "Cafés"],
  ["dentist", "Dentists"],
  ["hairdresser", "Hair salons"],
  ["car_repair", "Auto repair"],
  ["hotel", "Hotels"],
] as const;
const stages = [
  "New",
  "Researching",
  "Ready to Contact",
  "Contacted",
  "Replied",
  "Interested",
  "Proposal Sent",
  "Won",
  "Lost",
  "Not Interested",
];
function Contact({
  label,
  value,
  url,
}: {
  label: string;
  value?: string | null;
  url?: string;
}) {
  const w = useWorkspace();
  return (
    <View style={s.line}>
      <Text style={s.eyebrow}>{label}</Text>
      {url ? (
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            void w.action(async () => {
              await Linking.openURL(url);
            })
          }
        >
          <Text style={[s.body, s.accent]}>{value}</Text>
        </Pressable>
      ) : (
        <Text style={s.body}>{value || "Not listed by source"}</Text>
      )}
    </View>
  );
}
function BusinessCard({
  business: b,
  lead,
}: {
  business: Business;
  lead?: Lead;
}) {
  const w = useWorkspace();
  const [details, setDetails] = useState(false),
    [notes, setNotes] = useState(lead?.notes || ""),
    [stage, setStage] = useState(lead?.status || "New");

  const website =
    b.website && /^https?:\/\//i.test(b.website) ? b.website : undefined;
  return (
    <View style={[s.card, { marginBottom: 14 }]}>
      <View style={s.row}>
        <Text style={s.monogram}>{b.name.slice(0, 1)}</Text>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.h3}>{b.name}</Text>
          <Text style={s.small}>
            {[b.city, b.region].filter(Boolean).join(", ")}
          </Text>
        </View>
      </View>
      <Text style={s.small}>
        {categories.find(([id]) => id === b.category)?.[1] ||
          b.category ||
          "Local business"}
      </Text>
      {b.description ? <Text style={s.body}>{b.description}</Text> : undefined}
      <Contact label="Address" value={b.address} />
      <Contact
        label="Phone"
        value={b.phone}
        url={b.phone ? `tel:${b.phone.replace(/[^+\d]/g, "")}` : undefined}
      />
      <Contact
        label="Public email"
        value={
          b.email ||
          (b.lastVerifiedAt
            ? b.websiteStatus === "found"
              ? "Not found on checked pages"
              : "Unable to confirm from website"
            : website
              ? "Not supplied · research website"
              : "Not listed by source")
        }
        url={b.email ? `mailto:${encodeURIComponent(b.email)}` : undefined}
      />
      {b.email ? (
        <Text style={s.small}>Published address · delivery not verified</Text>
      ) : undefined}
      <Contact
        label="Website"
        value={website ? new URL(website).hostname : undefined}
        url={website}
      />
      <Text style={s.small}>
        {b.websiteStatus === "not_checked"
          ? "Website not researched"
          : `Website: ${b.websiteStatus.replaceAll("_", " ")}`}
        {b.opportunityScore !== null
          ? ` · Opportunity score ${b.opportunityScore}`
          : ""}
      </Text>
      {!lead && website ? (
        <Button
          quiet
          disabled={w.busy || !!w.research || w.saved.includes(b.id)}
          title={
            w.research?.businessId === b.id
              ? "Researching…"
              : "Research website · 1 credit"
          }
          onPress={() => void w.action(() => w.verify(b))}
        />
      ) : undefined}
      {!lead ? (
        <Button
          disabled={
            w.busy || w.saved.includes(b.id) || w.research?.businessId === b.id
          }
          title={w.saved.includes(b.id) ? "Saved" : "＋ Save lead"}
          onPress={() => void w.action(() => w.save(b))}
        />
      ) : (
        <>
          <Text style={s.label}>Pipeline stage</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Chips
              items={stages.map((v) => [v, v])}
              value={stage}
              onChange={setStage}
            />
          </ScrollView>
          <Field
            label="Notes"
            multiline
            value={notes}
            onChangeText={setNotes}
            maxLength={5000}
            style={{ minHeight: 100, textAlignVertical: "top" }}
          />
          <Button
            title="Save changes"
            disabled={w.busy}
            onPress={() =>
              void w.action(() =>
                w.updateLead(lead.id, { status: stage, notes }),
              )
            }
          />
        </>
      )}
      <Button
        quiet
        title={
          details ? "Hide details & sources" : "Business details & sources"
        }
        onPress={() => setDetails(!details)}
      />
      {details ? (
        <View style={{ gap: 8 }}>
          <Text style={s.body}>
            Opening hours: {b.openingHours || "Not listed"}
          </Text>
          <Text style={s.small}>
            Last researched:{" "}
            {b.lastVerifiedAt
              ? new Date(b.lastVerifiedAt).toLocaleString()
              : "Not researched"}
          </Text>
          {b.emailSource && /^https?:\/\//i.test(b.emailSource) ? (
            <Contact
              label="Email source"
              value={b.emailSource}
              url={b.emailSource}
            />
          ) : undefined}
          {b.evidence?.map((e, i) => (
            <Text key={i} style={s.small}>
              • {e}
            </Text>
          ))}
          <Text style={s.small}>
            Source IDs: {b.sourceIds?.join(", ") || "Not provided"}
          </Text>
        </View>
      ) : undefined}
      <Text style={s.small}>
        {b.provenance.attribution} · {b.provenance.license}
      </Text>
    </View>
  );
}
export function Discover() {
  const w = useWorkspace();
  const [country, setCountry] = useState("US"),
    [region, setRegion] = useState(""),
    [city, setCity] = useState(""),
    [category, setCategory] = useState("restaurant"),
    [keyword, setKeyword] = useState(""),
    [expanded, setExpanded] = useState(!w.job),
    [filter, setFilter] = useState("all"),
    [query, setQuery] = useState("");

  const shown = w.results.filter(
    (b) =>
      b.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === "all" || !!b[filter as "phone" | "email" | "website"]),
  );
  const header = (
    <View style={{ gap: 18, marginBottom: 18 }}>
      <Text style={s.eyebrow}>YOUR DISCOVERY WORKSPACE</Text>
      <Text style={s.title}>
        A new connection{"\n"}
        <Text style={s.accent}>starts here.</Text>
      </Text>
      <Text style={s.body}>
        Find the right businesses. Make your next move.
      </Text>
      <View style={s.row}>
        <Text style={s.small}>
          {w.usage
            ? Math.max(
                0,
                w.usage.plan.credits - w.usage.used - w.usage.reserved,
              )
            : "—"}{" "}
          credits available
        </Text>
        <Button
          quiet
          title="Recent searches"
          onPress={() => router.push("/history")}
        />
      </View>
      <Feedback />
      <View style={s.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded(!expanded)}
          style={[s.row, { minHeight: 44 }]}
        >
          <Text style={s.label}>
            {w.job ? "Search settings" : "Choose your market"}
          </Text>
          <Text style={s.accent}>{expanded ? "−" : "＋"}</Text>
        </Pressable>
        {expanded ? (
          <>
            <Text style={s.label}>Country</Text>
            <Chips
              items={[
                ["US", "United States"],
                ["CA", "Canada"],
                ["GB", "United Kingdom"],
                ["AU", "Australia"],
              ]}
              value={country}
              onChange={(v) => {
                setCountry(v);
                setRegion("");
              }}
            />
            <Field
              label="State / province (optional)"
              value={region}
              onChangeText={setRegion}
              placeholder="e.g. Texas"
            />
            <Field
              label="City"
              value={city}
              onChangeText={setCity}
              placeholder="e.g. Abilene"
            />
            <Text style={s.label}>What are you looking for?</Text>
            <Chips items={categories} value={category} onChange={setCategory} />
            <Field
              label="Business name (optional)"
              value={keyword}
              onChangeText={setKeyword}
            />
            <Button
              title={w.busy ? "Please wait…" : "Discover businesses →"}
              disabled={w.busy || w.loading}
              onPress={() =>
                void w.action(() =>
                  w.search({
                    country,
                    region: region.trim(),
                    city: city.trim(),
                    category,
                    keyword: keyword.trim(),
                  }),
                )
              }
            />
            <Text style={s.small}>Up to 20 results · 1 search credit</Text>
          </>
        ) : undefined}
      </View>
      {w.job ? (
        <>
          <Text style={s.eyebrow}>YOUR DISCOVERY</Text>
          <Text style={s.h2}>{w.job.input?.city || "Research"} results</Text>
          <Text style={s.small}>
            {shown.length} shown · {w.results.length} loaded
          </Text>
          {w.loading ? (
            <Loading
              label={
                w.job.status === "completed"
                  ? "Loading results…"
                  : `Search ${w.job.status}…`
              }
            />
          ) : undefined}
          {w.results.length ? (
            <>
              <Field
                label="Find in these results"
                value={query}
                onChangeText={setQuery}
              />
              <Chips
                items={[
                  ["all", "All results"],
                  ["email", "Has email"],
                  ["phone", "Has phone"],
                  ["website", "Has website"],
                ]}
                value={filter}
                onChange={setFilter}
              />
            </>
          ) : undefined}
        </>
      ) : undefined}
    </View>
  );
  return (
    <KeyboardAvoidingView
      style={s.page}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <FlatList
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.content}
        data={shown}
        keyExtractor={(b) => b.id}
        renderItem={({ item }) => <BusinessCard business={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          w.job && !w.loading ? (
            <View style={s.card}>
              <Text style={s.h3}>
                {w.results.length
                  ? "No results match these filters"
                  : "No businesses to show"}
              </Text>
              <Text style={s.body}>
                {w.results.length
                  ? "Filters apply only to the businesses loaded in this search."
                  : "Try another category or check the city and state."}
              </Text>
              {w.results.length ? (
                <Button
                  quiet
                  title="Clear filters"
                  onPress={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                />
              ) : undefined}
            </View>
          ) : undefined
        }
        ListFooterComponent={
          w.cursor ? (
            <Button
              title="Load more businesses"
              disabled={w.busy}
              onPress={() => void w.action(w.more)}
            />
          ) : undefined
        }
      />
    </KeyboardAvoidingView>
  );
}
export function Leads() {
  const w = useWorkspace();
  const { action, refresh } = w;
  useFocusEffect(
    React.useCallback(() => {
      void action(refresh);
    }, [action, refresh]),
  );
  return (
    <FlatList
      style={s.page}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.content}
      data={w.leads}
      keyExtractor={(l) => l.id}
      renderItem={({ item }) => (
        <BusinessCard
          key={`${item.id}:${item.status}:${item.notes}`}
          business={item.business}
          lead={item}
        />
      )}
      ListHeaderComponent={
        <View style={{ gap: 16, marginBottom: 18 }}>
          <Text style={s.eyebrow}>FROM POSSIBILITY TO PIPELINE</Text>
          <Text style={s.title}>
            Your next{"\n"}
            <Text style={s.accent}>conversation.</Text>
          </Text>
          <Text style={s.body}>
            Keep promising businesses and the next step in one place.
          </Text>
          <Feedback />
          {w.busy ? <Loading /> : undefined}
        </View>
      }
      ListEmptyComponent={
        !w.busy ? (
          <Text style={s.body}>
            Save a business from Discover to start your pipeline.
          </Text>
        ) : undefined
      }
      ListFooterComponent={
        w.leadCursor ? (
          <Button
            title="Load more leads"
            disabled={w.busy}
            onPress={() => void w.action(w.moreLeads)}
          />
        ) : undefined
      }
    />
  );
}
export function History() {
  const w = useWorkspace();
  const { action, refresh } = w;
  useFocusEffect(
    React.useCallback(() => {
      void action(refresh);
    }, [action, refresh]),
  );
  return (
    <FlatList
      style={s.page}
      contentContainerStyle={s.content}
      data={w.history}
      keyExtractor={(j) => j.id}
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          <Text style={s.eyebrow}>PICK UP WHERE YOU LEFT OFF</Text>
          <Text style={s.title}>Search history</Text>
          <Feedback />
          {w.busy ? <Loading /> : undefined}
        </View>
      }
      ListEmptyComponent={
        !w.busy ? (
          <Text style={s.body}>Your searches will appear here.</Text>
        ) : undefined
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            w.selectJob(item);
            router.navigate("/");
          }}
          style={s.card}
        >
          <Text style={s.h3}>{item.input?.city || "Business research"}</Text>
          <Text style={s.body}>
            {item.input?.region} · {item.input?.category || item.kind}
          </Text>
          <Text style={s.small}>{item.status} →</Text>
        </Pressable>
      )}
    />
  );
}
export function Account() {
  const w = useWorkspace();
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Text style={s.eyebrow}>YOUR WORKSPACE</Text>
      <Text style={s.title}>
        Make room for{"\n"}
        <Text style={s.accent}>opportunity.</Text>
      </Text>
      <Feedback />
      <View style={s.card}>
        <Text style={s.h2}>{w.usage?.plan.name || "Free"} plan</Text>
        <Text style={s.body}>{w.user?.email}</Text>
        <Text style={s.title}>
          {w.usage?.used || 0}
          <Text style={s.body}> / {w.usage?.plan.credits || 100} credits</Text>
        </Text>
        <Text style={s.body}>
          {w.usage?.reserved || 0} credits reserved for active jobs
        </Text>
        <Button
          quiet
          title="Refresh workspace"
          disabled={w.busy}
          onPress={() => void w.action(w.refresh)}
        />
      </View>
      <Text style={s.small}>
        Your saved leads and workspace are shared with the website. Payments are
        not enabled.
      </Text>
      <View style={s.card}>
        <Text style={s.label}>Private testing connection</Text>
        <Text selectable style={s.small}>
          {baseUrl}
        </Text>
        <Text style={s.small}>
          Keep your computer running and connected to the same Wi-Fi. Expo Go is
          a preview; this is not a store release.
        </Text>
      </View>
      <Button
        quiet
        title="Sign out"
        disabled={w.busy}
        onPress={() => void w.action(() => signOut(auth))}
      />
    </ScrollView>
  );
}
