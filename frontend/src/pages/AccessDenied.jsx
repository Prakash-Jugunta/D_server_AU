
import { Link } from "react-router-dom";

function AccessDenied() {
    return (
        <div className="access-denied">
            <h1>Access Restricted</h1>

            <p>
                This community is members-only.
            </p>

            <p>
                You need to be a member of our Discord
                server to access this website.
            </p>

            <a
                href="YOUR_DISCORD_INVITE_LINK"
                target="_blank"
                rel="noopener noreferrer"
            >
                Join Our Discord Server
            </a>

            <p>
                Already a member?
            </p>

            <Link to="/">
                Return to Home
            </Link>
        </div>
    );
}

export default AccessDenied;
