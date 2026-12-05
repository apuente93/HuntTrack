import AppKit
import CoreText
import PDFKit

struct Block: Decodable {
    let text: String
    let style: String
}
struct Resume: Decodable {
    let title: String
    let blocks: [Block]
}

guard CommandLine.arguments.count == 2 else { exit(1) }
let resume = try JSONDecoder().decode(Resume.self, from: FileHandle.standardInput.readDataToEndOfFile())
let output = URL(fileURLWithPath: CommandLine.arguments[1])
var page = CGRect(x: 0, y: 0, width: 612, height: 792)
let text = NSMutableAttributedString(string: "")
for item in resume.blocks {
    let style = NSMutableParagraphStyle()
    style.lineSpacing = 1.8
    let size: CGFloat
    let fontWeight: NSFont.Weight
    switch item.style {
    case "name":
        size = 23; fontWeight = .bold; style.paragraphSpacing = 5
    case "headline":
        size = 12; fontWeight = .semibold; style.paragraphSpacing = 4
    case "contact":
        size = 10; fontWeight = .regular; style.paragraphSpacing = 8
    case "section":
        size = 11; fontWeight = .bold; style.paragraphSpacingBefore = 9; style.paragraphSpacing = 4
    case "role":
        size = 10.5; fontWeight = .bold; style.paragraphSpacingBefore = 4; style.paragraphSpacing = 3
    case "bullet":
        size = 10.5; fontWeight = .regular; style.headIndent = 12; style.paragraphSpacing = 4
    default:
        size = 10.5; fontWeight = .regular; style.paragraphSpacing = 5
    }
    let prefix = item.style == "bullet" ? "•  " : ""
    text.append(NSAttributedString(string: prefix + item.text + "\n", attributes: [
        .font: NSFont.systemFont(ofSize: size, weight: fontWeight),
        .paragraphStyle: style,
        .foregroundColor: NSColor.black
    ]))
}

let framePath = CGPath(rect: CGRect(x: 51, y: 44, width: 510, height: 704), transform: nil)
let framesetter = CTFramesetterCreateWithAttributedString(text)
let frame = CTFramesetterCreateFrame(framesetter, CFRangeMake(0, 0), framePath, nil)
guard CTFrameGetVisibleStringRange(frame).length == text.length,
      let context = CGContext(output as CFURL, mediaBox: &page, [kCGPDFContextTitle: resume.title] as CFDictionary) else {
    fputs("Résumé does not fit on one Letter page.\n", stderr)
    exit(1)
}
context.beginPDFPage(nil)
context.textMatrix = .identity
CTFrameDraw(frame, context)
context.endPDFPage()
context.closePDF()
guard let document = PDFDocument(url: output),
      document.pageCount == 1,
      let extracted = document.string,
      extracted.contains("EXPERIENCE"),
      extracted.contains("EDUCATION") else {
    fputs("Rendered résumé did not pass text extraction.\n", stderr)
    exit(1)
}
