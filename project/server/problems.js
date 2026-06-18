export const problems = [
  {
    id: 1,
    title: "Two Sum",
    difficulty: "Easy",
    description: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input would have exactly one solution, and you may not use the same element twice.",
    examples: [
      { input: "nums = [2,7,11,15], target = 9", output: "[0,1]", explanation: "Because nums[0] + nums[1] == 9, we return [0, 1]." },
      { input: "nums = [3,2,4], target = 6", output: "[1,2]", explanation: "" },
      { input: "nums = [3,3], target = 6", output: "[0,1]", explanation: "" }
    ],
    functionName: "twoSum",
    params: ["nums", "target"],
    testCases: [
      { input: [[2,7,11,15], 9], expected: [0,1] },
      { input: [[3,2,4], 6], expected: [1,2] },
      { input: [[3,3], 6], expected: [0,1] },
      { input: [[1,2,3,4,5], 8], expected: [2,4] },
      { input: [[0,4,3,0], 0], expected: [0,3] }
    ],
    defaultCode: {
      javascript: "function twoSum(nums, target) {\n  // Write your code here\n  \n}",
      python: "def twoSum(nums, target):\n    # Write your code here\n    pass",
      cpp: "class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your code here\n        \n    }\n};"
    }
  },
  {
    id: 2,
    title: "Valid Parentheses",
    difficulty: "Easy",
    description: "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. An input string is valid if: open brackets must be closed by the same type of brackets, and open brackets must be closed in the correct order.",
    examples: [
      { input: "s = \"()\"", output: "true", explanation: "" },
      { input: "s = \"()[]{}\"", output: "true", explanation: "" },
      { input: "s = \"(]\"", output: "false", explanation: "" }
    ],
    functionName: "isValid",
    params: ["s"],
    testCases: [
      { input: ["()"], expected: true },
      { input: ["()[]{}"], expected: true },
      { input: ["(]"], expected: false },
      { input: ["([)]"], expected: false },
      { input: ["{[]}"], expected: true }
    ],
    defaultCode: {
      javascript: "function isValid(s) {\n  // Write your code here\n  \n}",
      python: "def isValid(s):\n    # Write your code here\n    pass",
      cpp: "class Solution {\npublic:\n    bool isValid(string s) {\n        // Write your code here\n        \n    }\n};"
    }
  },
  {
    id: 3,
    title: "Binary Search",
    difficulty: "Easy",
    description: "Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums. If target exists, then return its index. Otherwise, return -1.",
    examples: [
      { input: "nums = [-1,0,3,5,9,12], target = 9", output: "4", explanation: "9 exists in nums and its index is 4" },
      { input: "nums = [-1,0,3,5,9,12], target = 2", output: "-1", explanation: "2 does not exist in nums so return -1" }
    ],
    functionName: "search",
    params: ["nums", "target"],
    testCases: [
      { input: [[-1,0,3,5,9,12], 9], expected: 4 },
      { input: [[-1,0,3,5,9,12], 2], expected: -1 },
      { input: [[5], 5], expected: 0 },
      { input: [[1,2,3,4,5], 3], expected: 2 },
      { input: [[1,2,3,4,5], 6], expected: -1 }
    ],
    defaultCode: {
      javascript: "function search(nums, target) {\n  // Write your code here\n  \n}",
      python: "def search(nums, target):\n    # Write your code here\n    pass",
      cpp: "class Solution {\npublic:\n    int search(vector<int>& nums, int target) {\n        // Write your code here\n        \n    }\n};"
    }
  },
  {
    id: 4,
    title: "Reverse Linked List",
    difficulty: "Easy",
    description: "Given the head of a singly linked list, reverse the list, and return the reversed list.",
    examples: [
      { input: "head = [1,2,3,4,5]", output: "[5,4,3,2,1]", explanation: "" },
      { input: "head = [1,2]", output: "[2,1]", explanation: "" },
      { input: "head = []", output: "[]", explanation: "" }
    ],
    functionName: "reverseList",
    params: ["head"],
    testCases: [
      { input: [[1,2,3,4,5]], expected: [5,4,3,2,1] },
      { input: [[1,2]], expected: [2,1] },
      { input: [[]], expected: [] },
      { input: [[1]], expected: [1] },
      { input: [[3,2,1]], expected: [1,2,3] }
    ],
    defaultCode: {
      javascript: "function reverseList(head) {\n  // Write your code here\n  // Input: array representing linked list\n  // Return: array representing reversed list\n  \n}",
      python: "def reverseList(head):\n    # Write your code here\n    # Input: list representing linked list\n    # Return: list representing reversed list\n    pass",
      cpp: "class Solution {\npublic:\n    vector<int> reverseList(vector<int>& head) {\n        // Write your code here\n        // Input: vector representing linked list\n        // Return: vector representing reversed list\n        \n    }\n};"
    }
  },
  {
    id: 5,
    title: "Maximum Subarray",
    difficulty: "Medium",
    description: "Given an integer array nums, find the subarray with the largest sum, and return its sum.",
    examples: [
      { input: "nums = [-2,1,-3,4,-1,2,1,-5,4]", output: "6", explanation: "The subarray [4,-1,2,1] has the largest sum 6." },
      { input: "nums = [1]", output: "1", explanation: "" },
      { input: "nums = [5,4,-1,7,8]", output: "23", explanation: "" }
    ],
    functionName: "maxSubArray",
    params: ["nums"],
    testCases: [
      { input: [[-2,1,-3,4,-1,2,1,-5,4]], expected: 6 },
      { input: [[1]], expected: 1 },
      { input: [[5,4,-1,7,8]], expected: 23 },
      { input: [[-1]], expected: -1 },
      { input: [[-2,-1]], expected: -1 }
    ],
    defaultCode: {
      javascript: "function maxSubArray(nums) {\n  // Write your code here\n  \n}",
      python: "def maxSubArray(nums):\n    # Write your code here\n    pass",
      cpp: "class Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        // Write your code here\n        \n    }\n};"
    }
  },
  {
    id: 6,
    title: "Climbing Stairs",
    difficulty: "Easy",
    description: "You are climbing a staircase. It takes n steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?",
    examples: [
      { input: "n = 2", output: "2", explanation: "1+1, 2" },
      { input: "n = 3", output: "3", explanation: "1+1+1, 1+2, 2+1" },
      { input: "n = 4", output: "5", explanation: "" }
    ],
    functionName: "climbStairs",
    params: ["n"],
    testCases: [
      { input: [2], expected: 2 },
      { input: [3], expected: 3 },
      { input: [4], expected: 5 },
      { input: [1], expected: 1 },
      { input: [5], expected: 8 }
    ],
    defaultCode: {
      javascript: "function climbStairs(n) {\n  // Write your code here\n  \n}",
      python: "def climbStairs(n):\n    # Write your code here\n    pass",
      cpp: "class Solution {\npublic:\n    int climbStairs(int n) {\n        // Write your code here\n        \n    }\n};"
    }
  },
  {
    id: 7,
    title: "FizzBuzz",
    difficulty: "Easy",
    description: "Given an integer n, return a string array answer (1-indexed) where answer[i] == 'FizzBuzz' if i is divisible by 3 and 5, answer[i] == 'Fizz' if i is divisible by 3, answer[i] == 'Buzz' if i is divisible by 5, and answer[i] == i (as a string) if none of the above conditions are true.",
    examples: [
      { input: "n = 3", output: "['1','2','Fizz']", explanation: "" },
      { input: "n = 5", output: "['1','2','Fizz','4','Buzz']", explanation: "" },
      { input: "n = 15", output: "['1','2','Fizz','4','Buzz','Fizz','7','8','Fizz','Buzz','11','Fizz','13','14','FizzBuzz']", explanation: "" }
    ],
    functionName: "fizzBuzz",
    params: ["n"],
    testCases: [
      { input: [3], expected: ["1","2","Fizz"] },
      { input: [5], expected: ["1","2","Fizz","4","Buzz"] },
      { input: [15], expected: ["1","2","Fizz","4","Buzz","Fizz","7","8","Fizz","Buzz","11","Fizz","13","14","FizzBuzz"] },
      { input: [1], expected: ["1"] },
      { input: [2], expected: ["1","2"] }
    ],
    defaultCode: {
      javascript: "function fizzBuzz(n) {\n  // Write your code here\n  \n}",
      python: "def fizzBuzz(n):\n    # Write your code here\n    pass",
      cpp: "class Solution {\npublic:\n    vector<string> fizzBuzz(int n) {\n        // Write your code here\n        \n    }\n};"
    }
  },
  {
    id: 8,
    title: "Palindrome Number",
    difficulty: "Easy",
    description: "Given an integer x, return true if x is a palindrome, and false otherwise. An integer is a palindrome when it reads the same forward and backward.",
    examples: [
      { input: "x = 121", output: "true", explanation: "121 reads as 121 from left to right and from right to left." },
      { input: "x = -121", output: "false", explanation: "From left to right, it reads -121. From right to left, it becomes 121-. Therefore it is not a palindrome." },
      { input: "x = 10", output: "false", explanation: "" }
    ],
    functionName: "isPalindrome",
    params: ["x"],
    testCases: [
      { input: [121], expected: true },
      { input: [-121], expected: false },
      { input: [10], expected: false },
      { input: [1], expected: true },
      { input: [12321], expected: true }
    ],
    defaultCode: {
      javascript: "function isPalindrome(x) {\n  // Write your code here\n  \n}",
      python: "def isPalindrome(x):\n    # Write your code here\n    pass",
      cpp: "class Solution {\npublic:\n    bool isPalindrome(int x) {\n        // Write your code here\n        \n    }\n};"
    }
  }
];

export function getRandomProblem() {
  return problems[Math.floor(Math.random() * problems.length)];
}
