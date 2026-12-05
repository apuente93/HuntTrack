import Foundation
import PDFKit

guard CommandLine.arguments.count == 2,
      let document = PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1])),
      document.pageCount > 0,
      document.pageCount <= 20 else {
    fputs("Cannot read PDF or file exceeds 20 pages.\n", stderr)
    exit(1)
}

let pages = (0..<document.pageCount).map { document.page(at: $0)?.string ?? "" }
guard pages.contains(where: { !$0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }) else {
    fputs("No text layer found in PDF.\n", stderr)
    exit(1)
}
FileHandle.standardOutput.write(try JSONEncoder().encode(pages))
