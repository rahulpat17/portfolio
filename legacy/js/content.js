/* ============================================================================
   CONTENT — this is the ONLY file you need to edit to fill in your info.
   ----------------------------------------------------------------------------
   Each of the four fish maps to one section. For every section you can set:
     species  : the fish name shown on the "you caught a…" ribbon
     title    : the heading inside the pop-up
     photo    : path to an image (drop files in assets/photos/), or "" for none
     body     : HTML string for the pop-up content. Use the helper snippets
                below, or write any HTML you like.

   Photos: put image files in  assets/photos/  and reference them like
     photo: "assets/photos/me.jpg"
   ========================================================================== */

const CONTENT = {
  /* -------------------------------------------------- BASS → About Me ----- */
  about: {
    species: "Largemouth Bass",
    title: "About Me",
    photo: "",                       // e.g. "assets/photos/me.jpg"
    body: `
      <p><em>[ Your intro goes here. ]</em> A couple of sentences on who you are,
      what you study/do, and what you're into.</p>
      <p>Tell them what you like building, what you're curious about, and one
      thing that makes you <strong>you</strong>.</p>
      <ul class="chips">
        <li>Interest one</li>
        <li>Interest two</li>
        <li>Interest three</li>
      </ul>
    `
  },

  /* -------------------------------------------------- PIKE → Experiences -- */
  experiences: {
    species: "Northern Pike",
    title: "Experiences",
    photo: "",
    body: `
      <ul class="timeline">
        <li>
          <span class="timeline__when">2025 — Present</span>
          <h3>Role / Title</h3>
          <span class="timeline__org">Company or organization</span>
          <p>One or two lines on what you did and the impact you had.</p>
        </li>
        <li>
          <span class="timeline__when">2024</span>
          <h3>Role / Title</h3>
          <span class="timeline__org">Company or organization</span>
          <p>One or two lines on what you did and the impact you had.</p>
        </li>
      </ul>
    `
  },

  /* -------------------------------------------------- WALLEYE → Projects -- */
  projects: {
    species: "Walleye",
    title: "Projects",
    photo: "",
    body: `
      <div class="cards">
        <article class="proj">
          <h3>Project name</h3>
          <p>Short description of what it does and the tech behind it.</p>
          <a href="#" target="_blank" rel="noopener">View →</a>
        </article>
        <article class="proj">
          <h3>Project name</h3>
          <p>Short description of what it does and the tech behind it.</p>
          <a href="#" target="_blank" rel="noopener">View →</a>
        </article>
      </div>
    `
  },

  /* -------------------------------------------------- STURGEON → Connect -- */
  connect: {
    species: "Lake Sturgeon",
    title: "Let's Connect",
    photo: "",
    body: `
      <p>Want to talk? Cast a line back my way.</p>
      <ul class="links">
        <li><a href="mailto:you@example.com">Email</a></li>
        <li><a href="#" target="_blank" rel="noopener">LinkedIn</a></li>
        <li><a href="#" target="_blank" rel="noopener">GitHub</a></li>
        <li><a href="#" target="_blank" rel="noopener">Resume (PDF)</a></li>
      </ul>
    `
  }
};
