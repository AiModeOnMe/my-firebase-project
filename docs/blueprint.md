# **App Name**: DutyRoster Pro

## Core Features:

- Academic Year & Semester Management: Create new academic years/semesters or select existing ones. Supports fields for academic year, semester (odd/even), student year, and examination dates. Examination dates can be set with up to 5 dates using the DD/MM/YYYY format.
- File Upload & Processing: Upload and process CSV/PDF/Excel files containing hall details (e.g., CS115, CS114, CS010) and staff details (S.No, Name, Dept, Duty Date).
- Automated Staff Assignment: Assign staff to exam halls based on their availability (duty date) as specified in the uploaded files. The LLM will act as a 'tool' to ensure appropriate staff are only selected on appropriate dates and it should also ensure no duplicate staff from being scheduled.
- Manual Assignment Overrides: Option to manually edit staff assignments after the automated process.
- Data Persistence: Data such as academic year, staff assignments, duty dates, are stored in the Firestore database.
- List Academic years: Display list of academic year options when application is opened

## Style Guidelines:

- Primary color: Deep purple (#673AB7) to convey organization and academic rigor.
- Background color: Light lavender (#EDE7F6) for a calm and focused atmosphere.
- Accent color: Warm orange (#FF9800) to highlight important actions and information.
- Body and headline font: 'Inter', a sans-serif font, for a modern, neutral, and easy-to-read interface.
- Use clean, professional icons representing staff, halls, and dates.
- Clean and organized layout with clear visual hierarchy.
- Subtle transitions and feedback animations for user interactions.