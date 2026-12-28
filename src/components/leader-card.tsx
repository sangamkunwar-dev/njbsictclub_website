import { useRef, type PointerEvent } from "react";
import { Github, Instagram, Linkedin, Mail, Twitter } from "lucide-react";
import type { TeamMember } from "@/lib/mock-data";
import { profileHref } from "@/lib/profile-links";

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
  ];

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
      className="group relative flex h-full flex-col items-center overflow-hidden rounded-2xl border border-border/60 bg-card p-3.5 sm:p-5 text-center shadow-card transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:border-primary/45 hover:shadow-elegant focus-within:-translate-y-1.5 focus-within:border-primary/45 focus-within:shadow-elegant active:scale-[0.98] active:duration-150 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:focus-within:translate-y-0"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 0%), color-mix(in oklab, var(--primary) 16%, transparent), transparent 70%)",
        }}
      />

      <div className="relative mb-2.5 sm:mb-3 size-16 sm:size-20 rounded-full bg-gradient-primary p-[2px] shadow-card transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:group-hover:scale-100">
        {member.avatar ? (
          <img
            src={member.avatar}
            alt={`${member.name}, ${member.position}`}
            loading="lazy"
            className="size-full rounded-full bg-muted object-cover"
          />
        ) : (
          <span className="flex size-full items-center justify-center rounded-full bg-card text-lg sm:text-xl font-bold text-primary">
            {initials}
          </span>
        )}
      </div>

      <h3 className="text-sm font-semibold leading-5 text-balance">{member.name}</h3>
      <p className="mt-0.5 text-xs font-medium text-primary">{member.position}</p>

      <div className="mt-2 sm:mt-3 flex min-h-6 sm:min-h-7 w-full items-center justify-center">
        <div className="flex flex-wrap items-center justify-center gap-0.5 sm:gap-1">
          {socials.map(({ label, href, icon: Icon }) =>
            href ? (
              <a
                key={label}
                href={href}
                target={href.startsWith("mailto:") ? undefined : "_blank"}
                rel={href.startsWith("mailto:") ? undefined : "noreferrer"}
                aria-label={
                  label === "Email" ? `Email ${member.name}` : `${member.name} on ${label}`
                }
                className="flex size-5 sm:size-6 items-center justify-center rounded-full border border-border/60 bg-background text-muted-foreground transition-colors duration-300 hover:border-primary/50 hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon className="size-2.5 sm:size-3" />
              </a>
            ) : (
              <span
                key={label}
                aria-hidden
                className="flex size-5 sm:size-6 items-center justify-center rounded-full border border-border/40 bg-background/60 text-muted-foreground/35"
              >
                <Icon className="size-2.5 sm:size-3" />
              </span>
            ),
          )}
        </div>
      </div>
    </article>
  );
}
