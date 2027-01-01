import { useState } from "react";
import { EMBEDS } from "../config";
import type { Content } from "../lib/types";
import { PageHead } from "../ui";
import { telLink } from "../lib/time";

function FormEmbed({
  title,
  description,
  src,
}: {
  title: string;
  description: string;
  src: string;
}) {
  return (
    <>
      <PageHead title={title} tone="amber">
        <p>{description}</p>
      </PageHead>

      <div className="page embed-page">
        {src ? (
          <iframe
            className="google-form"
            src={src}
            title={title}
            loading="lazy"
            allowFullScreen
          />
        ) : (
          <div className="embed-placeholder">
            <span className="embed-symbol">↗</span>
            <h2>Form coming soon</h2>
            <p>
              The HnM team is setting up this Google Form. Check back shortly.
            </p>
          </div>
        )}
      </div>
    </>
  );
}

export const SuggestionsPage = () => (
  <FormEmbed
    title="Menu suggestions"
    description="What would you like to see on next month's menu?"
    src={EMBEDS.menuSuggestion}
  />
);

export const FeedbackPage = () => (
  <FormEmbed
    title="Daily mess feedback"
    description="Share honest feedback about today's meals. Your response helps us improve."
    src={EMBEDS.dailyFeedback}
  />
);

export function POCsPage({ content }: { content: Content }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const matches = (p: Content["pocs"][number]) =>
    `${p.name} ${p.rollNo} ${p.contactNo} ${p.hostel} ${p.responsibility}`
      .toLowerCase()
      .includes(q);

  const leaders = content.pocs.filter(
    (p) =>
      /^(secretary|joint secretary)$/i.test(p.responsibility) &&
      matches(p)
  );

  const hostelPocs = content.pocs.filter(
    (p) =>
      !/^(secretary|joint secretary)$/i.test(p.responsibility) &&
      matches(p)
  );

  const hostels = [
    ...new Set(
      hostelPocs.map((p) => p.hostel.trim()).filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));

  const card = (p: Content["pocs"][number]) => (
    <article className="poc-card" key={`${p.rollNo}-${p.name}`}>
      <span className="poc-monogram">
        {p.name
          .split(/\s+/)
          .map((w) => w[0])
          .slice(0, 2)
          .join("")
          .toUpperCase()}
      </span>

      <div className="poc-card-details">
        <h3>{p.name}</h3>
        <p>{p.rollNo || "Roll number not added"}</p>

        {p.responsibility && (
          <span className="poc-responsibility">
            {p.responsibility}
          </span>
        )}

        {p.contactNo && (
          <a className="poc-phone" href={telLink(p.contactNo)}>
            Call {p.contactNo}
          </a>
        )}
      </div>
    </article>
  );

  return (
    <>
      <PageHead title="Hostel POCs" tone="green">
        <p>Find the right person for the right responsibility.</p>
      </PageHead>

      <div className="page">
        <input
          className="search"
          type="search"
          placeholder="Search name, roll number, hostel or responsibility"
          aria-label="Search hostel POCs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {leaders.length > 0 && (
          <section className="poc-section poc-leadership">
            <div className="poc-section-title">
              <h2>HnM Leadership</h2>
              <span>Committee office bearers</span>
            </div>
            <div className="poc-grid">{leaders.map(card)}</div>
          </section>
        )}

        {hostels.map((hostel) => {
          const people = hostelPocs.filter(
            (p) => p.hostel.trim() === hostel
          );

          return (
            <section className="poc-section" key={hostel}>
              <div className="poc-section-title">
                <h2>{hostel}</h2>
                <span>
                  {people.length} POC{people.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="poc-grid">{people.map(card)}</div>
            </section>
          );
        })}

        {hostelPocs.some((p) => !p.hostel.trim()) && (
          <section className="poc-section">
            <div className="poc-section-title">
              <h2>Other Contacts</h2>
              <span>Hostel not specified</span>
            </div>
            <div className="poc-grid">
              {hostelPocs
                .filter((p) => !p.hostel.trim())
                .map(card)}
            </div>
          </section>
        )}

        {!leaders.length && !hostelPocs.length && (
          <div className="embed-placeholder">
            <h2>
              {content.pocs.length
                ? "No matching POCs"
                : "POC directory coming soon"}
            </h2>
            <p>
              {content.pocs.length
                ? "Try another name, roll number, hostel or responsibility."
                : "The HnM team will publish the hostel point-of-contact list here."}
            </p>
          </div>
        )}
      </div>
    </>
  );
}