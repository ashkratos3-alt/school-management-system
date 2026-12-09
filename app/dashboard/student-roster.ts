type NamedStudent = {
  name: string;
};

function normalizeStudentName(name: string) {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
}

export function mergeStudentRoster<
  TSaved extends NamedStudent,
  TDemo extends NamedStudent,
>(savedStudents: TSaved[], demoStudents: TDemo[]) {
  const savedNames = new Set(
    savedStudents.map((student) => normalizeStudentName(student.name)),
  );
  const seenDemoNames = new Set<string>();
  const roster: Array<
    (TSaved & { isDemo: false }) | (TDemo & { isDemo: true })
  > = savedStudents.map((student) => ({ ...student, isDemo: false }));

  for (const student of demoStudents) {
    const normalizedName = normalizeStudentName(student.name);

    if (savedNames.has(normalizedName) || seenDemoNames.has(normalizedName)) {
      continue;
    }

    seenDemoNames.add(normalizedName);
    roster.push({ ...student, isDemo: true });
  }

  return roster;
}
