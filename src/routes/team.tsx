import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Github, Instagram, Linkedin, Mail, Twitter, Globe } from "lucide-react";
import { useMembersStore } from "@/lib/store";
import { profileHref, websiteUrl } from "@/lib/profile-links";
import { Badge } from "@/components/ui/badge";
import { MemberGridSkeleton } from "@/components/data-skeletons";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/team")({
  head: () => ({
    meta: [
      { title: "Team — ICT Club of NJBS" },
      { name: "description", content: "Meet the leadership and members of the ICT Club of NJBS." },
      { property: "og:title", content: "Our Team — ICT Club of NJBS" },
      { property: "og:description", content: "Meet the students building the ICT Club community." },
    ],
  }),
  component: TeamPage,
});

const DEPTS = ["All", "Executive", "Tech", "Design", "Events", "Media"] as const;

function TeamPage() {
  const [dept, setDept] = useState<(typeof DEPTS)[number]>("All");
  const [teamMembers, , ready] = useMembersStore();
  const members = teamMembers
    .filter((m) => dept === "All" || m.department === dept)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-8 sm:py-12 md:py-16">
      <div className="text-center mb-8 sm:mb-12">
        <Badge variant="secondary" className="mb-3">
          Our people
        </Badge>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-display">Meet the team</h1>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-xl mx-auto text-balance">
          Organized by hierarchy and department — every member listed here helps run the club.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2 mb-6 sm:mb-10">
        {DEPTS.map((d) => (
          <button
            key={d}
            onClick={() => setDept(d)}
            className={cn(
              "px-4 py-1.5 text-sm font-medium rounded-full border transition-all",
              dept === d
                ? "bg-gradient-primary text-primary-foreground border-transparent shadow-elegant"
                : "border-border hover:bg-surface",
            )}
          >
            {d}
          </button>
        ))}
      </div>

      {!ready ? (
        <MemberGridSkeleton count={8} />
      ) : members.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">
          No members in this department yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {members.map((m) => (
            <div
              key={m.id}
              className="group flex h-full flex-col rounded-2xl border border-border/50 bg-surface-elevated p-3.5 sm:p-6 hover:shadow-elegant hover:-translate-y-1 transition-all"
            >
              <div className="relative mb-3 sm:mb-4">
                <img
                  src={m.avatar}
                  alt={m.name}
                  loading="lazy"
                  className="mx-auto h-20 w-20 sm:h-24 sm:w-24 rounded-full ring-2 ring-primary/20 bg-muted object-cover"
                />
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-gradient-primary px-2 py-0.5 text-[10px] font-mono text-primary-foreground shadow-elegant">
                  #{m.order}
                </div>
              </div>
              <div className="flex flex-1 flex-col text-center">
                <h3 className="text-sm sm:text-base font-semibold text-balance">{m.name}</h3>
                <p className="text-xs text-primary font-medium mt-0.5">{m.position}</p>
                <p className="text-[10px] text-muted-foreground font-mono mt-1 break-all">
                  {m.memberId}
                </p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-2 sm:mt-3 line-clamp-2">
                  {m.bio}
                </p>
                <div className="flex flex-wrap justify-center gap-1 mt-2 sm:mt-3">
                  {m.skills.slice(0, 3).map((s) => (
                    <span
                      key={s}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <div className="mt-auto pt-3 sm:pt-4 flex flex-wrap justify-center gap-1.5 sm:gap-2 opacity-80 sm:opacity-60 group-hover:opacity-100 transition-opacity">
                  {(() => {
                    const github = profileHref(m.socials.github, "github");
                    const instagram = profileHref(m.socials.instagram, "instagram");
                    const orgUrl = websiteUrl(m.orgUrl);
                    const website = websiteUrl(m.website);
                    const linkedin = profileHref(m.socials.linkedin, "linkedin");
                    const twitter = profileHref(m.socials.twitter, "twitter");
                    return (
                      <>
                        {github && (
                          <a
                            href={github}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${m.name} GitHub`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Github className="h-4 w-4" />
                          </a>
                        )}
                        {instagram && (
                          <a
                            href={instagram}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${m.name} Instagram`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Instagram className="h-4 w-4" />
                          </a>
                        )}
                        {orgUrl && (
                          <a
                            href={orgUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${m.name} organization`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Github className="h-4 w-4" />
                          </a>
                        )}
                        {website && (
                          <a
                            href={website}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${m.name} website`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Globe className="h-4 w-4" />
                          </a>
                        )}
                        {linkedin && (
                          <a
                            href={linkedin}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${m.name} LinkedIn`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Linkedin className="h-4 w-4" />
                          </a>
                        )}
                        {twitter && (
                          <a
                            href={twitter}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${m.name} Twitter`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Twitter className="h-4 w-4" />
                          </a>
                        )}
                        {m.socials.email && (
                          <a
                            href={`mailto:${m.socials.email}`}
                            aria-label={`Email ${m.name}`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Mail className="h-4 w-4" />
                          </a>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
