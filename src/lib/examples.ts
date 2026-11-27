export type Example = {
  id: string;
  title: string;
  blurb: string;
  idea: string;
};

export const EXAMPLES: Example[] = [
  {
    id: "expenses",
    title: "Expense tracker",
    blurb: "See where your money goes each month.",
    idea: "I want a simple app to track my everyday spending. I add what I spent, how much and what it was for, and it shows me where my money is going each month.",
  },
  {
    id: "gst",
    title: "GST calculator",
    blurb: "Add or remove 10% GST in one tap.",
    idea: "I run a small business in Australia. I want a calculator that adds GST to a price or works out how much GST is inside a price, so I can quote customers quickly.",
  },
  {
    id: "split",
    title: "Bill splitter",
    blurb: "Split costs between friends, like Splitwise.",
    idea: "I share costs with friends on trips and dinners. I want an app where we add who paid for what, and it tells us who owes whom so we can settle up.",
  },
];
