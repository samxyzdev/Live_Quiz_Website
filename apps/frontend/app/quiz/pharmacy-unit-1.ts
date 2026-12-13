import type { EditorQuestion } from "@repo/zod";

// Python for Pharmacy, Unit 1. The correct choice is indexed from zero.
export const pharmacyQuestions: Omit<EditorQuestion, "diagram">[] = [
  // Python in a pharmacy, tools and libraries (slides 3–13).
  {
    text: "Which task is an example of automation in a pharmacy?",
    choices: [
      "Counting boxes by hand",
      "Writing each sale in a notebook",
      "Using a script to create a daily sales report",
      "Reading a printed stock list",
    ],
    correct: 2,
  },
  {
    text: "What runs the instructions in a Python program?",
    choices: [
      "Python interpreter",
      "Text editor",
      "Package installer",
      "File manager",
    ],
    correct: 0,
  },
  {
    text: "What does IDE stand for?",
    choices: [
      "Interactive Data Editor",
      "Internet Development Engine",
      "Integrated Data Entry",
      "Integrated Development Environment",
    ],
    correct: 3,
  },
  {
    text: "Which library helps you analyse a table of pharmacy sales?",
    choices: ["datetime", "pandas", "math", "Matplotlib"],
    correct: 1,
  },
  {
    text: "Which library would you use to draw a chart of daily stock levels?",
    choices: ["statistics", "csv", "Matplotlib", "datetime"],
    correct: 2,
  },
  {
    text: "Which terminal command shows the installed Python version?",
    choices: [
      "python -m pip list",
      "python --version",
      "python inventory.py",
      "python -m pip show pandas",
    ],
    correct: 1,
  },
  {
    text: "Which command installs pandas?",
    choices: [
      "python -m pip install pandas",
      "python -m pip show pandas",
      "python -m pip uninstall pandas",
      "python -m pip list",
    ],
    correct: 0,
  },
  {
    text: "Which line prints Vitamin C when you run a Python script?",
    choices: [
      'name = "Vitamin C"',
      'str("Vitamin C")',
      'type("Vitamin C")',
      'print("Vitamin C")',
    ],
    correct: 3,
  },

  // Variables, data types and conversion (slides 14–16, 20 and 31).
  {
    text: "Which is a valid Python variable name?",
    choices: ["2stock", "stock-2", "stock_2", "stock 2"],
    correct: 2,
  },
  {
    text: "You set stock = 50 and then stock = 60. What does print(stock) show?",
    choices: ["50", "60", "110", "10"],
    correct: 1,
  },
  {
    text: "What is the Python data type of 12.5?",
    choices: ["float", "int", "str", "bool"],
    correct: 0,
  },
  {
    text: "If available = True, what is the data type of available?",
    choices: ["str", "float", "bool", "int"],
    correct: 2,
  },
  {
    text: "A user types 20 into input(). What data type does input() return?",
    choices: ["int", "bool", "float", "str"],
    correct: 3,
  },
  {
    text: 'What does int("25") return?',
    choices: [
      'The string "25"',
      "The integer 25",
      "The float 25.0",
      "The Boolean True",
    ],
    correct: 1,
  },
  {
    text: 'Which expression converts the text "12.5" to a decimal number?',
    choices: ['str("12.5")', 'int("12.5")', 'type("12.5")', 'float("12.5")'],
    correct: 3,
  },

  // Output, arithmetic and stock updates (slides 17–21).
  {
    text: 'If qty = 4, what does print(f"{qty} boxes") display?',
    choices: ["4 boxes", "{qty} boxes", "qty boxes", "boxes 4"],
    correct: 0,
  },
  {
    text: "You have 10 strips. Which expression counts full packs of 3?",
    choices: ["10 % 3", "10 / 3", "10 // 3", "10 ** 3"],
    correct: 2,
  },
  {
    text: "How many strips are left over when Python calculates 10 % 3?",
    choices: ["0", "1", "3", "7"],
    correct: 1,
  },
  {
    text: "Which expression checks whether stock equals 50?",
    choices: ["stock == 50", "stock = 50", "stock != 50", "stock >= 50"],
    correct: 0,
  },
  {
    text: "Which operator checks that both conditions are true?",
    choices: ["or", "not", "==", "and"],
    correct: 3,
  },
  {
    text: "Stock starts at 50. What is its value after stock += 20 and then stock -= 10?",
    choices: ["60", "70", "40", "80"],
    correct: 0,
  },

  // Labels, string methods and slicing (slides 22–24).
  {
    text: 'What does print("Vitamin" + " " + "C") display?',
    choices: ["VitaminC", "Vitamin+C", "Vitamin C", "C Vitamin"],
    correct: 2,
  },
  {
    text: "Which method removes extra spaces from both ends of a medicine name?",
    choices: ["split()", "strip()", "upper()", "find()"],
    correct: 1,
  },
  {
    text: 'What does print("MED123"[0:3]) display?',
    choices: ["MED1", "123", "ME", "MED"],
    correct: 3,
  },
  {
    text: 'What does print("MED123"[-1]) display?',
    choices: ["M", "3", "1", "D"],
    correct: 1,
  },

  // Standard library, scripts, debugging and the stock calculator (slides 25–35).
  {
    text: "If sales = [10, 20, 30], what does statistics.mean(sales) return?",
    choices: ["20", "60", "30", "10"],
    correct: 0,
  },
  {
    text: "Which symbol starts a single-line comment in Python?",
    choices: ["//", "%", "#", "**"],
    correct: 2,
  },
  {
    text: "Which filename uses the standard extension for a Python script?",
    choices: [
      "inventory.csv",
      "inventory.py",
      "inventory.txt",
      "inventory.xlsx",
    ],
    correct: 1,
  },
  {
    text: 'If qty = "5", why does qty + 2 raise a TypeError?',
    choices: [
      "The name qty is invalid",
      "Python cannot add two integers",
      "The number 2 needs a decimal point",
      "The code tries to add text and an integer",
    ],
    correct: 3,
  },
  {
    text: "A pharmacy has 20 packs at ₹15 each. What stock value should the calculator show?",
    choices: ["₹35.00", "₹150.00", "₹300.00", "₹200.00"],
    correct: 2,
  },
];
