const demo = process.env.NEXT_PUBLIC_DEMO === "true";
export default demo ? { output:"export", distDir:"demo-out" } : {};
