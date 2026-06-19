import fs from 'fs';
import path from 'path';

const pagesDir = '/home/ubuntu/sportsradarltd-website/client/src/pages';

// Files that need back arrows and proper layout
const filesToFix = [
  'AdminBlogPosts.tsx',
  'AdminRentalServices.tsx',
  'AdminCaseStudies.tsx',
  'AdminApplicationNotes.tsx',
  'AdminSocialMedia.tsx'
];

function addBackArrowAndLayout(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const fileName = path.basename(filePath);
  
  console.log(`\nProcessing: ${fileName}`);
  
  // Check if already has ArrowLeft
  if (content.includes('ArrowLeft')) {
    console.log(`  ✓ Already has ArrowLeft`);
    return false;
  }
  
  // Check if already has Header/Footer
  const hasHeader = content.includes('import Header');
  const hasFooter = content.includes('import Footer');
  const hasLink = content.includes('import { Link }') || content.includes('import { useLocation, Link }');
  
  console.log(`  Header: ${hasHeader}, Footer: ${hasFooter}, Link: ${hasLink}`);
  
  // Add ArrowLeft to lucide imports
  content = content.replace(
    /from ['"]lucide-react['"]/,
    (match) => {
      const beforeMatch = content.substring(0, content.indexOf(match));
      const importLine = beforeMatch.split('\n').pop() + match;
      if (!importLine.includes('ArrowLeft')) {
        return match.replace(/\} from/, ', ArrowLeft } from');
      }
      return match;
    }
  );
  
  // Add Header, Footer, Link imports if missing
  if (!hasHeader) {
    const lastImportIndex = content.lastIndexOf('import ');
    const endOfLastImport = content.indexOf(';', lastImportIndex) + 1;
    content = content.slice(0, endOfLastImport) + 
              "\nimport Header from '@/components/Header';" +
              content.slice(endOfLastImport);
  }
  
  if (!hasFooter) {
    const lastImportIndex = content.lastIndexOf('import ');
    const endOfLastImport = content.indexOf(';', lastImportIndex) + 1;
    content = content.slice(0, endOfLastImport) + 
              "\nimport Footer from '@/components/Footer';" +
              content.slice(endOfLastImport);
  }
  
  if (!hasLink) {
    // Add Link to wouter import
    if (content.includes("from 'wouter'")) {
      content = content.replace(
        /import \{ ([^}]+) \} from ['"]wouter['"]/,
        "import { $1, Link } from 'wouter'"
      );
    } else {
      const lastImportIndex = content.lastIndexOf('import ');
      const endOfLastImport = content.indexOf(';', lastImportIndex) + 1;
      content = content.slice(0, endOfLastImport) + 
                "\nimport { Link } from 'wouter';" +
                content.slice(endOfLastImport);
    }
  }
  
  // Fix toast calls - replace toast({ title: ... }) with toast.success(...)
  content = content.replace(/toast\(\{\s*title:\s*['"]([^'"]+)['"]\s*\}\)/g, "toast.success('$1')");
  content = content.replace(/toast\(\{\s*title:\s*['"]Error['"]\s*,\s*description:\s*([^,}]+),\s*variant:\s*['"]destructive['"]\s*\}\)/g, "toast.error($1)");
  
  fs.writeFileSync(filePath, content);
  console.log(`  ✓ Fixed imports and toast calls`);
  return true;
}

console.log('=== Fixing Admin Pages ===');

let fixedCount = 0;
for (const file of filesToFix) {
  const filePath = path.join(pagesDir, file);
  if (fs.existsSync(filePath)) {
    if (addBackArrowAndLayout(filePath)) {
      fixedCount++;
    }
  } else {
    console.log(`\n⚠️  File not found: ${file}`);
  }
}

console.log(`\n=== Summary: Fixed ${fixedCount} files ===`);
