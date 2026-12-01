
import React from "react";
import { NavLink } from "react-router-dom";

const Footer = () => {
    return (
        <footer className="mt-6 flex flex-col justify-between gap-2 border-t border-[#e1e6ed] pt-3 text-[10px] text-[#929baa] sm:flex-row">

            <span>
                © 2026 MediStock IMS v2.4.1
            </span>

            <div className="flex items-center gap-5">

                <NavLink
                    to="/support"
                    className={({ isActive }) =>
                        `cursor-pointer transition ${
                            isActive
                                ? "text-[#00549a]"
                                : "hover:text-[#00549a]"
                        }`
                    }
                >
                    Support Center
                </NavLink>

                <NavLink
                    to="/privacy"
                    className={({ isActive }) =>
                        `cursor-pointer transition ${
                            isActive
                                ? "text-[#00549a]"
                                : "hover:text-[#00549a]"
                        }`
                    }
                >
                    Privacy Policy
                </NavLink>

                <NavLink
                    to="/terms"
                    className={({ isActive }) =>
                        `cursor-pointer transition ${
                            isActive
                                ? "text-[#00549a]"
                                : "hover:text-[#00549a]"
                        }`
                    }
                >
                    Terms of Service
                </NavLink>

            </div>

        </footer>
    );
};

export default Footer;

