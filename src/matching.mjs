function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

export function matchProjects(projects, preferences = {}) {
  const query = normalize(preferences.query);
  const category = normalize(preferences.category);
  const difficulty = normalize(preferences.difficulty);
  const vibe = normalize(preferences.vibe);
  const skill = normalize(preferences.skill);
  const maxHours = Number(preferences.maxHours || 0);

  return projects
    .map((project) => {
      let score = 0;
      const searchable = [
        project.title,
        project.tagline,
        project.summary,
        project.category,
        project.difficulty,
        ...project.skills,
      ].join(" ").toLowerCase();
      if (query && !searchable.includes(query)) return null;
      if (category && normalize(project.category) !== category) return null;
      if (difficulty && normalize(project.difficulty) !== difficulty) return null;
      if (vibe && normalize(project.vibe) !== vibe) return null;
      if (skill && !project.skills.some((item) => normalize(item) === skill)) return null;
      if (maxHours > 0 && project.hours > maxHours) return null;

      if (vibe && normalize(project.vibe) === vibe) score += 30;
      if (skill && project.skills.some((item) => normalize(item) === skill)) score += 25;
      if (difficulty && normalize(project.difficulty) === difficulty) score += 20;
      if (category && normalize(project.category) === category) score += 15;
      if (maxHours > 0) score += Math.max(0, 10 - Math.abs(maxHours - project.hours));
      return { ...project, matchScore: score };
    })
    .filter(Boolean)
    .sort((a, b) => b.matchScore - a.matchScore || a.hours - b.hours || a.title.localeCompare(b.title));
}
