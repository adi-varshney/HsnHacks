export const grades = ["6", "7", "8", "9", "10", "11", "12"];
export const experiences = ["Just getting started", "Some experience", "Experienced builder"];
export const teamOptions = ["Looking for teammates", "Already have a team", "Planning to work solo"];
export function validateRegistration(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { error: "Please complete the registration form." };
  const fields = { firstName: 80, lastName: 80, schoolEmail: 254, personalEmail: 254, school: 150, grade: 2, experience: 40, team: 40, teammates: 400, notes: 1000 };
  const data = {};
  for (const [key, max] of Object.entries(fields)) {
    if (input[key] != null && typeof input[key] !== "string") return { error: "Please check your form entries." };
    data[key] = (input[key] || "").trim();
    if (data[key].length > max) return { error: "One of your answers is too long. Please shorten it and try again." };
  }
  if (!data.firstName || !data.lastName || !data.school) return { error: "Please enter your name and school." };
  data.schoolEmail = data.schoolEmail.toLowerCase();
  data.personalEmail = data.personalEmail.toLowerCase();
  if (!/^[^\s@]+@wwprsd\.org$/.test(data.schoolEmail)) return { error: "Enter your WW-P school email ending in @wwprsd.org." };
  if (data.personalEmail && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.personalEmail) || data.personalEmail.endsWith("@wwprsd.org"))) {
    return { error: "Enter a valid personal email outside @wwprsd.org, or leave it blank." };
  }
  if (!grades.includes(data.grade) || !experiences.includes(data.experience) || !teamOptions.includes(data.team)) return { error: "Please select your grade, experience, and team status." };
  if (input.consent !== true) return { error: "Please agree to the registration data notice." };
  if (data.team !== "Already have a team") data.teammates = "";
  return { data: { ...data, consent: true } };
}
