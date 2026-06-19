#!/usr/bin/env python3

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
import re

def create_overview_docx():
    doc = Document()
    
    # Set margins
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)
    
    # Title
    title = doc.add_heading('Sports Radar Ltd Website', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    subtitle = doc.add_heading('Complete Feature Overview & Admin Panel Documentation', level=2)
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    # Read the markdown file
    with open('/home/ubuntu/sportsradarltd-website/SPORTS_RADAR_LTD_WEBSITE_OVERVIEW.md', 'r') as f:
        content = f.read()
    
    # Process content line by line
    lines = content.split('\n')
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        
        # Skip the markdown title and subtitle (already added)
        if line.startswith('# Sports Radar Ltd Website'):
            i += 1
            continue
        
        # Headers
        if line.startswith('## '):
            doc.add_heading(line[3:], level=1)
        elif line.startswith('### '):
            doc.add_heading(line[4:], level=2)
        elif line.startswith('#### '):
            doc.add_heading(line[5:], level=3)
        
        # Bold text
        elif line.startswith('**') and line.endswith('**'):
            p = doc.add_paragraph()
            p.add_run(line[2:-2]).bold = True
        
        # Bullet points
        elif line.startswith('- '):
            doc.add_paragraph(line[2:], style='List Bullet')
        
        # Numbered lists
        elif re.match(r'^\d+\.', line):
            doc.add_paragraph(line, style='List Number')
        
        # Code blocks
        elif line.startswith('```'):
            # Collect code block content
            i += 1
            code_lines = []
            while i < len(lines) and not lines[i].strip().startswith('```'):
                code_lines.append(lines[i])
                i += 1
            
            # Add code block
            if code_lines:
                code_para = doc.add_paragraph()
                code_run = code_para.add_run('\n'.join(code_lines))
                code_run.font.name = 'Courier New'
                code_run.font.size = Pt(9)
        
        # Horizontal rules
        elif line == '---':
            doc.add_paragraph()  # Add spacing
        
        # Regular paragraphs
        elif line and not line.startswith('#'):
            doc.add_paragraph(line)
        
        i += 1
    
    # Save document
    doc.save('/home/ubuntu/sportsradarltd-website/Sports_Radar_Ltd_Website_Overview.docx')
    print("Overview DOCX created successfully!")

if __name__ == "__main__":
    create_overview_docx()
