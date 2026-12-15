import React, { useState, useCallback, useRef } from "react";
import { Field } from "formik";
import parse from "html-react-parser";
import { Dialog, DialogContent, DialogTitle } from "@components/ui";

import TipBot from "../../TipBot";
import Static from "../../../utilities/staticData";
import {
  FormikInput,
  FormikPassword,
  FormikCheckbox
} from "../../FormikWrappers";
import {
  Title,
  Subtitle,
  Description,
  QuestionWrapper,
  InputGroupWrapper,
  InputWrapper,
  TermsWrapper,
  TermsStatement,
  Term
} from "./Questions.styles";
import { ElectronicSignaturesModal } from "../../Terms/ElectronicSignaturesModal";
import { FinancialPrivacyModal } from "../../Terms/FinancialPrivacyModal";

export const Account = () => {
  const [openSignatureModal, setOpenSignatureModal] = useState(false);
  const [openPrivacyModal, setOpenPrivacyModal] = useState(false);
  const [privacyTerms, setPrivacyCheckbox] = useState(false);
  const [reportingTerms, setReportingCheckbox] = useState(false);

  // The terms dialogs open from buttons outside a DialogTrigger, so focus is
  // returned to the opening button by hand when they close.
  const modalOpener = useRef<HTMLElement | null>(null);
  const rememberOpener = () => {
    modalOpener.current = document.activeElement as HTMLElement | null;
  };
  const restoreFocus = (e: Event) => {
    e.preventDefault();
    modalOpener.current?.focus();
  };

  const toggleSignatureModal = () => {
    rememberOpener();
    setOpenSignatureModal(!openSignatureModal);
  };
  const togglePrivacyModal = () => {
    rememberOpener();
    setOpenPrivacyModal(!openPrivacyModal);
  };

  const handlePrivacyCheckbox = () => setPrivacyCheckbox(!privacyTerms);
  const handleReportingCheckbox = () => setReportingCheckbox(!reportingTerms);

  const speechMarkup = useCallback(() => {
    return {
      __html: "Great! You're so close. Just need a super secure password."
    };
  }, []);

  const { title, subtitle, description } = Static.questions.account;

  return (
    <QuestionWrapper>
      <TipBot speech={speechMarkup()} />
      <InputGroupWrapper>
        <Title>{parse(title)}</Title>
        <Subtitle>{parse(subtitle)}</Subtitle>
        <Description>{parse(description)}</Description>

        <InputWrapper>
          <Field
            name="email"
            id="email"
            component={FormikInput}
            label="Email"
            type="email"
            autoComplete="email"
            aria-required="true"
          />
        </InputWrapper>

        <InputWrapper>
          <Field
            name="password"
            id="password"
            component={FormikPassword}
            label="Password"
            autoComplete="new-password"
            aria-required="true"
          />
        </InputWrapper>

        <InputWrapper>
          <Field
            name="passwordConfirm"
            id="passwordConfirm"
            component={FormikPassword}
            label="Re-type Password"
            autoComplete="new-password"
            aria-required="true"
          />
        </InputWrapper>

        <TermsWrapper>
          <Term>
            <Field type="checkbox" name="acceptPrivacyTerms">
              {(formikProps: any) => (
                <FormikCheckbox
                  {...formikProps}
                  accepted={privacyTerms}
                  handleTermCheckbox={handlePrivacyCheckbox}
                />
              )}
            </Field>
            <TermsStatement
              htmlFor="acceptPrivacyTerms"
              accepted={privacyTerms}
            >
              I have received and read the&nbsp;
              <button type="button" onClick={togglePrivacyModal}>
                Privacy Policy
              </button>
              .
            </TermsStatement>
          </Term>

          <Term>
            <Field type="checkbox" name="acceptReportingTerms">
              {(formikProps: any) => (
                <FormikCheckbox
                  {...formikProps}
                  accepted={reportingTerms}
                  handleTermCheckbox={handleReportingCheckbox}
                />
              )}
            </Field>
            <TermsStatement
              htmlFor="acceptReportingTerms"
              accepted={reportingTerms}
            >
              By clicking &quot;Sign Up&quot; I agree to the&nbsp;
              <button type="button" onClick={toggleSignatureModal}>
                Terms &amp; Conditions
              </button>
            </TermsStatement>
          </Term>

          <Dialog
            open={openSignatureModal}
            onOpenChange={setOpenSignatureModal}
          >
            <DialogContent
              aria-describedby={undefined}
              onCloseAutoFocus={restoreFocus}
              className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-lg p-6"
            >
              <DialogTitle className="sr-only">
                Terms &amp; Conditions
              </DialogTitle>
              <ElectronicSignaturesModal />
            </DialogContent>
          </Dialog>

          <Dialog open={openPrivacyModal} onOpenChange={setOpenPrivacyModal}>
            <DialogContent
              aria-describedby={undefined}
              onCloseAutoFocus={restoreFocus}
              className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-lg p-6"
            >
              <DialogTitle className="sr-only">Privacy Policy</DialogTitle>
              <FinancialPrivacyModal />
            </DialogContent>
          </Dialog>
        </TermsWrapper>
      </InputGroupWrapper>
    </QuestionWrapper>
  );
};
