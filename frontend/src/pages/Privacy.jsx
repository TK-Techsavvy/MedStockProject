
import React from "react";
import { useNavigate } from "react-router-dom";

const Privacy = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-full bg-white">

            {/* HEADER */}
            <div className="border-b border-[#e1e6ed] bg-white px-5 py-4">
                <div className="flex items-center justify-between">

                    <div>
                        <h1 className="text-[17px] font-bold text-[#26344d]">
                            Privacy Policy
                        </h1>

                        <p className="mt-1 text-[10px] text-[#8993a4]">
                            Information management within MediStock IMS.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="rounded-[5px] border border-[#d5dce6] bg-white px-4 py-2 text-[10px] font-semibold text-[#536176] transition hover:bg-[#f4f7fa]"
                    >
                        Back
                    </button>

                </div>
            </div>


            {/* CONTENT */}
            <div className="space-y-4 px-5 py-5">

                <section className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                    <h2 className="text-[12px] font-bold text-[#26344d]">
                        Information Managed
                    </h2>

                    <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                        MediStock IMS manages information required for
                        inventory management, including medicines,
                        suppliers, stock levels, orders, transactions and
                        user accounts.
                    </p>

                </section>


                <section className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                    <h2 className="text-[12px] font-bold text-[#26344d]">
                        Account Information
                    </h2>

                    <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                        User account information is used to authenticate
                        users and provide access to functions according to
                        their assigned role and permissions.
                    </p>

                </section>


                <section className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                    <h2 className="text-[12px] font-bold text-[#26344d]">
                        System Records
                    </h2>

                    <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                        Inventory activities, orders and transactions may
                        be recorded to support stock management, reporting,
                        accountability and auditing.
                    </p>

                </section>


                <section className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                    <h2 className="text-[12px] font-bold text-[#26344d]">
                        Data Protection
                    </h2>

                    <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                        Users should protect their login credentials and
                        should only access information and system functions
                        permitted by their assigned role.
                    </p>

                </section>

            </div>

        </div>
    );
};

export default Privacy;

