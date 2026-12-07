// Default FAQ content, used until the owner saves changes in /admin/faq
// (saved content lives in .data/faqs.json). Links: [link text](/path).

export type Faq = {
  id: string;
  q: string;
  a: string;
};

export const faqs: Faq[] = [
  {
    id: "classes",
    q: "What classes do you offer?",
    a: "We teach CPR, AED, First Aid, and BLS (Basic Life Support) for healthcare providers. You can take a single course or combine CPR, AED, and First Aid into one class.",
  },
  {
    id: "location",
    q: "Do you come to us, or do we come to you?",
    a: "Either one. We can bring the training to your school, church, business, or home, or you can meet us at our training center in Trenton.",
  },
  {
    id: "audience",
    q: "Who are your classes for?",
    a: "Anyone who wants to be ready to help in an emergency: individuals, families, schools, churches, businesses, community groups, and healthcare workers who need BLS.",
  },
  {
    id: "instructor",
    q: "Who teaches the classes?",
    a: "Helping Hands Solutions was founded by a Licensed Practical Nurse and CPR Instructor, so every class is taught with real healthcare experience behind it.",
  },
  {
    id: "nervous",
    q: "I've never done CPR before. Will I be nervous?",
    a: "That's completely normal, and it's exactly who we're here for. Our classes are calm, hands-on, and built around your real questions. Certification with no pressure, just practice. You'll leave ready, not just certified.",
  },
  {
    // REVIEW: confirm certification body and validity period.
    id: "certification",
    q: "How long is my certification good for?",
    a: "Most CPR, AED, First Aid, and BLS certifications are valid for two years. We'll let you know the details for your specific course when you book.",
  },
  {
    id: "cost",
    q: "How much does a class cost?",
    a: "Pricing depends on the course and the size of your group. See our [pricing page](/pricing) or contact us for a group quote.",
  },
  {
    id: "schedule",
    q: "How do I schedule a class?",
    a: "Just [reach out](/contact) with the course you're interested in, how many people will attend, and whether you'd like us to come to you. We'll find a time that works for your group.",
  },
];
