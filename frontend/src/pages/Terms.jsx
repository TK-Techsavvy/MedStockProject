
import React from "react";
import { useNavigate } from "react-router-dom";

const Terms = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-full bg-white">

            {/* HEADER */}
            <div className="border-b border-[#e1e6ed] bg-white px-5 py-4">
                <div className="flex items-center justify-between">

                    <div>
                        <h1 className="text-[17px] font-bold text-[#26344d]">
                            Terms of Service
                        </h1>

                        <p className="mt-1 text-[10px] text-[#8993a4]">
                            Terms governing the use of MediStock IMS.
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
                        System Use
                    </h2>

                    <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                        MediStock IMS is intended to support legitimate
                        inventory management activities, including medicine
                        management, supplier management, purchasing,
                        transactions, reporting and auditing.
                    </p>

                </section>


                <section className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                    <h2 className="text-[12px] font-bold text-[#26344d]">
                        User Responsibilities
                    </h2>

                    <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                        Users are responsible for keeping their credentials
                        secure and for performing activities only within the
                        permissions assigned to their account.
                    </p>

                </section>


                <section className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                    <h2 className="text-[12px] font-bold text-[#26344d]">
                        Inventory Records
                    </h2>

                    <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                        Inventory, order and transaction information should
                        be entered accurately and maintained in accordance
                        with the organisation's operational procedures.
                    </p>

                </section>


                <section className="rounded-[7px] border border-[#e0e5ec] bg-white p-4">

                    <h2 className="text-[12px] font-bold text-[#26344d]">
                        Access Control
                    </h2>

                    <p className="mt-2 text-[11px] leading-[1.7] text-[#788396]">
                        Access to MediStock functions is controlled through
                        user roles and permissions. Users must not attempt
                        to access functions or information outside their
                        authorised access.
                    </p>

                </section>

            </div>

        </div>
    );
};

export default Terms;
