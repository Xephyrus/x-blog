/** Homepage / about profile data — single source of truth */

export const skills = [
  { name: "HTML / CSS", percent: 95, delay: 0 },
  { name: "JavaScript / TypeScript", percent: 85, delay: 0.1 },
  { name: "React / Vue", percent: 80, delay: 0.2 },
  { name: "Node.js", percent: 60, delay: 0.3 },
  { name: "Python", percent: 35, delay: 0.4 },
] as const;

export const hobbies = [
  { name: "玩电脑游戏", percent: 100, delay: 0 },
  { name: "听音乐", percent: 90, delay: 0.1 },
  { name: "观看体育赛事", percent: 90, delay: 0.2 },
  { name: "阅读", percent: 80, delay: 0.3 },
  { name: "游泳", percent: 75, delay: 0.4 },
] as const;

export const timeline = [
  {
    year: "少年时期",
    text: "在湖南怀化的小村庄里对电脑与编程产生兴趣，开始自学基础。",
  },
  {
    year: "大学",
    text: "接受系统的计算机教育，打下算法与工程基础。",
  },
  {
    year: "自学前端",
    text: "深入 React、Vue、TypeScript，在实际项目中积累经验。",
  },
  {
    year: "现在",
    text: "持续深耕前端，并向全栈与云原生拓展；用博客记录学习与思考。",
  },
] as const;
