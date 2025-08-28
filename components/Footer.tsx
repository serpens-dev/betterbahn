import React from "react";

// footer-komponente für die fußzeile der seite
export const Footer: React.FC = () => {
	return (
		<section className="py-20 flex flex-col items-center">
			<span className="mb-2">Ein Projekt von Lukas Weihrauch</span>
			<a
				href="https://github.com/l2xu/betterbahn"
				target="_blank"
				rel="noopener noreferrer"
				className="text-blue-600 hover:underline text-lg mt-2"
			>
				GitHub
			</a>
		</section>
	);
};
