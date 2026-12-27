import { useRef, type PointerEvent } from "react";
import { Github, Instagram, Linkedin, Mail, Twitter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TeamMember } from "@/lib/mock-data";
import { profileHref } from "@/lib/profile-links";
import { cn } from "@/lib/utils";

// Hidden until hover/focus on mouse devices; always visible on touch screens.
const REVEAL_ON_HOVER =
  "[@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 motion-reduce:transition-none";

export function LeaderCard({ member }: { member: TeamMember }) {
  const cardRef = useRef<HTMLElement>(null);

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    card.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  };

  const socialsInput = member.socials ?? {};
  const socials = [
    { label: "GitHub", href: profileHref(socialsInput.github, "github"), icon: Github },
    {
      label: "Instagram",
      href: profileHref(socialsInput.instagram, "instagram"),
      icon: Instagram,
    },
    { label: "LinkedIn", href: profileHref(socialsInput.linkedin, "linkedin"), icon: Linkedin },
    { label: "X / Twitter", href: profileHref(socialsInput.twitter, "twitter"), icon: Twitter },
    {
      label: "Email",
      href: socialsInput.email ? `mailto:${socialsInput.email}` : "",
      icon: Mail,
    },
  ].filter((item): item is typeof item & { href: string } => Boolean(item.href));
  const skills = member.skills ?? [];

  const initials = member.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/60 bg-card shadow-card transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2 hover:border-primary/45 hover:shadow-elegant focus-within:-translate-y-2 focus-within:border-primary/45 focus-within:shadow-elegant active:scale-[0.985] active:duration-150 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:focus-within:translate-y-0"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(380px circle at var(--spot-x, 50%) var(--spot-y, 0%), color-mix(in oklab, var(--primary) 16%, transparent), transparent 68%)",
        }}
      />

      <div className="relative overflow-hidden border-b border-border/60 bg-gradient-to-br from-primary/12 via-muted to-primary-glow/20">
        <div className="flex aspect-[16/10] items-center justify-center">
          <div className="relative size-28 rounded-full bg-gradient-primary p-[3px] shadow-elegant transition-transform duration-500 ease-out group-hover:scale-[1.06] motion-reduce:group-hover:scale-100">
            {member.avatar ? (
              <img
                src={member.avatar}
                alt={`${member.name}, ${member.position}`}
                loading="lazy"
                className="size-full rounded-full bg-card object-cover"
              />
            ) : (
              <span className="flex size-full items-center justify-center rounded-full bg-card text-2xl font-bold text-primary">
                {initials}
              </span>
            )}
          </div>
        </div>
        <Badge
          variant="outline"
          className="absolute left-4 top-4 rounded-full border-border/70 bg-card/85 px-3 py-1 text-[11px] font-medium backdrop-blur"
        >
          {member.department}
        </Badge>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          {member.position}
        </p>
        <h3 className="mt-1.5 font-display text-lg font-semibold tracking-tight">
          {member.name}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{member.bio}</p>

        {skills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {skills.slice(0, 3).map((skill) => (
              <Badge
                key={skill}
                variant="outline"
                className="rounded-full border-border/70 bg-primary/5 px-2.5 py-0.5 text-[11px] font-medium text-foreground/80"
              >
                {skill}
              </Badge>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/60 pt-4">
          {socials.length > 0 ? (
            <div
              className={cn(
                "flex items-center gap-1.5 transition-all duration-500 ease-out",
                REVEAL_ON_HOVER,
              )}
            >
              {socials.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel={href.startsWith("mailto:") ? undefined : "noreferrer"}
                  aria-label={
                    label === "Email" ? `Email ${member.name}` : `${member.name} on ${label}`
                  }
                  className="flex size-8 items-center justify-center rounded-full border border-border/60 bg-background text-muted-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Icon className="size-3.5" />
                </a>
              ))}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">NJBS ICT Club</span>
          )}
          <span className="ml-auto shrink-0 font-mono text-[10px] tracking-tight text-muted-foreground">
            {member.memberId}
          </span>
        </div>
      </div>
    </article>
  );
}
