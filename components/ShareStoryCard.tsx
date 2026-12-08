/* eslint-disable @next/next/no-img-element */
import StoryShare from "./StoryShare";

/** Homepage card: share the project on your Instagram story (NGL-style link sticker). */
export default function ShareStoryCard() {
  return (
    <div className="card mx-auto max-w-4xl overflow-hidden">
      <div className="grid items-center gap-6 p-6 sm:grid-cols-[1fr_auto] sm:p-8">
        <div className="text-center sm:text-left">
          <p className="eyebrow">Share on your IG story</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold italic text-forest sm:text-4xl">Decorate someone&apos;s Christmas tree with letters</h2>
          <p className="mt-3 font-sans text-ink/70">
            Share your own tree so friends land right on it, or share the whole project so they can write to anyone in the School of Computing. Add the link sticker and you&apos;re done.
          </p>
          <div className="mt-5">
            <StoryShare label="Share on IG Story" />
          </div>
        </div>
        <img
          src="/api/story"
          alt="Preview of the Instagram story card"
          width={1080}
          height={1920}
          loading="lazy"
          className="mx-auto hidden aspect-[9/16] w-40 rounded-2xl object-cover shadow-card sm:block"
        />
      </div>
    </div>
  );
}
