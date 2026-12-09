export type DemoStatus = "PRESENT" | "ABSENT" | "WAITING";

export type DemoStudent = {
  id: string;
  name: string;
  studentNumber: string;
  grade: string;
  status: DemoStatus;
};

export const demoStudents: DemoStudent[] = [
  { id: "demo-001", name: "Ava Patel", studentNumber: "DEMO-001", grade: "Grade 10", status: "PRESENT" },
  { id: "demo-002", name: "Noah Johnson", studentNumber: "DEMO-002", grade: "Grade 11", status: "PRESENT" },
  { id: "demo-003", name: "Mia Chen", studentNumber: "DEMO-003", grade: "Grade 9", status: "ABSENT" },
  { id: "demo-004", name: "Lucas Martin", studentNumber: "DEMO-004", grade: "Grade 12", status: "PRESENT" },
  { id: "demo-005", name: "Sophie Wilson", studentNumber: "DEMO-005", grade: "Grade 10", status: "ABSENT" },
  { id: "demo-006", name: "Ella Thompson", studentNumber: "DEMO-006", grade: "Grade 9", status: "WAITING" },
  { id: "demo-007", name: "Ethan Walker", studentNumber: "DEMO-007", grade: "Grade 11", status: "WAITING" },
  { id: "demo-008", name: "Isla Brown", studentNumber: "DEMO-008", grade: "Grade 12", status: "WAITING" },
  { id: "demo-009", name: "Oliver Garcia", studentNumber: "DEMO-009", grade: "Grade 10", status: "WAITING" },
  { id: "demo-010", name: "Amara Davis", studentNumber: "DEMO-010", grade: "Grade 9", status: "WAITING" },
  { id: "demo-011", name: "Rebecca Hall", studentNumber: "DEMO-011", grade: "Grade 9", status: "PRESENT" },
  { id: "demo-012", name: "Benjamin King", studentNumber: "DEMO-012", grade: "Grade 10", status: "PRESENT" },
  { id: "demo-013", name: "Chloe Wright", studentNumber: "DEMO-013", grade: "Grade 11", status: "PRESENT" },
  { id: "demo-014", name: "Daniel Scott", studentNumber: "DEMO-014", grade: "Grade 12", status: "PRESENT" },
  { id: "demo-015", name: "Grace Lee", studentNumber: "DEMO-015", grade: "Grade 9", status: "PRESENT" },
  { id: "demo-016", name: "Henry Adams", studentNumber: "DEMO-016", grade: "Grade 10", status: "ABSENT" },
  { id: "demo-017", name: "Zoe Turner", studentNumber: "DEMO-017", grade: "Grade 11", status: "ABSENT" },
  { id: "demo-018", name: "Jack Robinson", studentNumber: "DEMO-018", grade: "Grade 12", status: "WAITING" },
  { id: "demo-019", name: "Lily Walker", studentNumber: "DEMO-019", grade: "Grade 9", status: "WAITING" },
  { id: "demo-020", name: "Samuel Green", studentNumber: "DEMO-020", grade: "Grade 10", status: "WAITING" },
];
