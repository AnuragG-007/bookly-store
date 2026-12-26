import { Aperture, BookOpen, Compass, Feather, Moon, Orbit, Sparkles } from "lucide-react";
import type { Book } from "@/lib/types";

const editions = [
  { ink: "#f8dbaa", paper: "#394d38", Mark: Feather },
  { ink: "#fee2d3", paper: "#753e4b", Mark: Moon },
  { ink: "#e2edf2", paper: "#25475e", Mark: Orbit },
  { ink: "#fff0ca", paper: "#9b5736", Mark: Compass },
  { ink: "#f2dfad", paper: "#423757", Mark: Sparkles },
  { ink: "#f8e6cf", paper: "#26645a", Mark: Aperture },
  { ink: "#3c3527", paper: "#e6c275", Mark: BookOpen },
];

export function BookCover({ book }: { book: Book }) {
  const index = Array.from(book.isbn || book.id).reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const { ink, paper, Mark } = editions[index % editions.length];
  const author = typeof book.author === "string" ? book.author : book.author.name;
  return (
    <div className="edition-cover" style={{ color: ink, backgroundColor: paper }} aria-hidden="true">
      {book.cover_image ? (
        // Seller uploads are served by the API's media host.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={book.cover_image} alt="" loading="lazy" />
      ) : (
        <div className="edition-frame">
          <span className="edition-author">{author}</span>
          <Mark className="edition-mark" strokeWidth={1} />
          <span className="edition-title">{book.title}</span>
        </div>
      )}
    </div>
  );
}
