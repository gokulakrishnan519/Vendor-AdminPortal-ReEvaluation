import React, { useContext, useEffect, useState } from "react";
import {
  Box,
  Paper,
  Table,
  TableContainer,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Select,
  MenuItem,
  TextField,
  Button,
  Grid,
  FormControlLabel,
  RadioGroup,
  Radio,
  Typography,
  Alert,
  Snackbar,
  Dialog,
  DialogContent,
  DialogContentText,
  DialogTitle,
  DialogActions,
  Modal,
  CircularProgress,
} from "@mui/material";
import axios from "axios";
import UserContext from "../../../../UseContext/UserContext";
import Loading from "../../../../Loading/Loading";
import { useNavigate } from "react-router-dom";
import { buttonStyle } from "../../../../style";
import ReturnRevaluationModal from "../ReturnRevaluationModal";

export default function RiskAssessment(props) {
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [riskData, setRiskData] = useState([]);
  const [overallriskLevel, setOverallRiskLevel] = useState("");
  const [allriskAssesmentData, setAllRiskAssesmentData] = useState(null);

  const [decision, setDecision] = useState("");
  const [comments, setComments] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMessage, setDialogMessage] = useState("");
  const [dialogType, setDialogType] = useState(""); // save | submit
  const [modal, setModal] = useState(false);

  const navigate = useNavigate();

  const handleStatusChange = (index, value) => {
    const isApplicable = value === true || value === "true";

    setRiskData((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              is_applicable: isApplicable,
              risk_level: isApplicable ? item.risk_level : "",
              remarks: isApplicable ? item.remarks : "",
            }
          : item,
      ),
    );
  };

  const handleRiskLevelChange = (index, value) => {
    setRiskData((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              risk_level: value,
            }
          : item,
      ),
    );
  };

  const handleRemarksChange = (index, value) => {
    setRiskData((prev) =>
      prev.map((item, i) => (i === index ? { ...item, remarks: value } : item)),
    );
  };

  const handleGetRiskAssesmentList = async () => {
    setLoading(true);

    try {
      const response = await axios.post(
        "http://10.50.20.89:9091/vendor-reevaluation/risk-assessment",
        {
          reevaluation_id: props.revaluation_id,
        },
      );

      const result = response.data?.data;

      setAllRiskAssesmentData(response.data);

      setRiskData(response?.data?.data?.details);
      console.log("ruririr", riskData);

      setOverallRiskLevel(result?.assessment?.overall_risk_level ?? "");

      setComments(result?.assessment?.comments ?? "");
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Something went wrong";

      sessionStorage.setItem("errormessge", errorMessage);
      navigate("/ErrorHandling");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (type) => {
    // Use API rows when available; otherwise use the default rows.
    const detailsToSubmit =
      Array.isArray(riskData) && riskData.length > 0
        ? riskData
        : defaultRiskData;

    // Validate Applicable for every row.
    const missingStatus = detailsToSubmit.some(
      (item) => item.is_applicable !== true && item.is_applicable !== false,
    );

    if (type == "SUBMIT" && missingStatus) {
      setErrorMessage(
        "Please select Applicable for every risk assessment row.",
      );
      return;
    }

    // Validate risk level only when applicable is true.
    const missingRiskLevel = detailsToSubmit.some(
      (item) =>
        item.is_applicable === true && !String(item.risk_level ?? "").trim(),
    );

    if (type == "SUBMIT" && missingRiskLevel) {
      setErrorMessage("Please select a Risk Level for every applicable row.");
      return;
    }

    setErrorMessage("");
    setLoading(true);

    const payload = {
      reevaluation_id: props.revaluation_id,
      action: type,
      overall_risk_level: overallriskLevel,
      comments: comments.trim(),
      action_by: sessionStorage.getItem("UserId"),

      details: detailsToSubmit.map((item) => ({
        ...item,
        is_applicable: item.is_applicable === true,
        risk_level: item.is_applicable === true ? item.risk_level : "",
      })),
    };

    try {
      console.log("Risk assessment payload:", payload);

      const response = await axios.post(
        "http://10.50.20.89:9091/vendor-reevaluation/risk-assessment/save",
        payload,
      );

      if (response.data?.status) {
        setDialogType(type === "COMPLETED" ? "Submit" : "Save");
        setDialogMessage(
          response.data.message || "Risk assessment saved successfully.",
        );
        setOpenDialog(true);
      } else {
        setErrorMessage(
          response.data?.message || "Unable to save risk assessment.",
        );
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Something went wrong";

      sessionStorage.setItem("errormessge", message);
      navigate("/ErrorHandling");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (modal == false) {
      handleGetRiskAssesmentList();
    }
  }, [modal]);

  const handleDialogOk = async () => {
    try {
      // Close dialog
      setOpenDialog(false);

      // Call APIs after clicking OK
      await handleGetRiskAssesmentList();
      await props.getProspectorData();

      // Optional
      setDialogMessage("");
      setDialogType("");

      // If submit, navigate if required
      // if (dialogType === "submit") {
      //   navigate("/your-route");
      // }
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || err.message || "Login failed";
      console.log(err);
      navigate("/ErrorHandling");
      sessionStorage.setItem("errormessge", errorMessage);
      setLoading(false);
    }
  };

  const reevaluationStatus = allriskAssesmentData?.data?.reevaluation?.status;

  // const assessmentStatus =
  //   allriskAssesmentData?.data?.assessment?.assessment_status;

  const isEditable = [
    "SUBMITTED",
    "UNDER_REVIEW",
    "RESUBMITTED",
    "MAIL_SENT",
  ].includes(reevaluationStatus);
  //  &&
  // assessmentStatus !== "COMPLETED";

  const [defaultRiskData, setDefaultRiskData] = useState([
    {
      id: 1,
      process_name: "Manufacturing Process",
      identified_risk: "Availability of machines",
      is_applicable: "",
      risk_level: "",
      remarks: "",
    },
    {
      id: 2,
      process_name: "Material Inspection",
      identified_risk: "Measuring instruments",
      is_applicable: "",
      risk_level: "",
      remarks: "",
    },
    {
      id: 3,
      process_name: "Human Resources",
      identified_risk: "Skilled personnel",
      is_applicable: "",
      risk_level: "",
      remarks: "",
    },
    {
      id: 4,
      process_name: "Financial",
      identified_risk: "Credit rating",
      is_applicable: "",
      risk_level: "",
      remarks: "",
    },
    {
      id: 5,
      process_name: "On-Time Delivery",
      identified_risk: "Schedule compliance",
      is_applicable: "",
      risk_level: "",
      remarks: "",
    },
    {
      id: 6,
      process_name: "Logistics",
      identified_risk: "Transportation",
      is_applicable: "",
      risk_level: "",
      remarks: "",
    },
    {
      id: 7,
      process_name: "Service",
      identified_risk: "Response to enquiry",
      is_applicable: "",
      risk_level: "",
      remarks: "",
    },
    {
      id: 8,
      process_name: "Quality Assurance",
      identified_risk: "Product consistency",
      is_applicable: "",
      risk_level: "",
      remarks: "",
    },
  ]);
  const handleDefaultRiskChange = (index, field, value) => {
    setDefaultRiskData((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;

        if (field === "is_applicable") {
          const isApplicable = value === true || value === "true";

          return {
            ...row,
            is_applicable: isApplicable,
            risk_level: "",
            remarks: "",
            //risk_level: isApplicable ? row.risk_level : "",
          };
        }

        return {
          ...row,
          [field]: value,
        };
      }),
    );
  };

  return (
    <div>
      {loading ? (
        <Loading />
      ) : (
        <Box sx={{ p: 3, backgroundColor: "white", mt: 3 }}>
          {/* Table */}

          <Dialog open={openDialog} onClose={handleDialogOk}>
            <DialogTitle>{dialogType}</DialogTitle>

            <DialogContent>
              <DialogContentText>{dialogMessage}</DialogContentText>
            </DialogContent>

            <DialogActions>
              <Button variant='contained' onClick={handleDialogOk}>
                OK
              </Button>
            </DialogActions>
          </Dialog>

          <Grid>
            {isEditable && (riskData?.length ?? 0) > 0 ? (
              <TableContainer sx={{ border: "1px solid #DDDEE0" }}>
                <Table>
                  <TableHead sx={{ bgcolor: "#F5F5F5" }}>
                    <TableRow>
                      <TableCell>Process</TableCell>
                      <TableCell>Identified risk</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        Applicable <span style={{ color: "#E63946" }}>*</span>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        Risk level <span style={{ color: "#E63946" }}>*</span>
                      </TableCell>
                      <TableCell>Observation</TableCell>
                    </TableRow>
                  </TableHead>

                  {loading ? (
                    <TableBody>
                      <TableRow>
                        <TableCell colSpan={5} align='center'>
                          <CircularProgress />
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  ) : (
                    <TableBody>
                      {riskData?.map((row, index) => (
                        <TableRow key={index}>
                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {row.process_name}
                          </TableCell>

                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {row.identified_risk}
                          </TableCell>

                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            <Select
                              value={row.is_applicable ?? ""}
                              onChange={(e) =>
                                handleStatusChange(index, e.target.value)
                              }
                              displayEmpty
                              size='small'
                              sx={{ width: 150 }}
                              renderValue={(selected) => {
                                if (selected === true) return "Yes";
                                if (selected === false) return "No";
                                return "Select Status";
                              }}
                            >
                              <MenuItem value='' disabled>
                                Select the Status
                              </MenuItem>

                              <MenuItem value={true}>Yes</MenuItem>
                              <MenuItem value={false}>No</MenuItem>
                            </Select>
                          </TableCell>

                          <TableCell>
                            <Select
                              value={row.risk_level}
                              onChange={(e) =>
                                handleRiskLevelChange(index, e.target.value)
                              }
                              renderValue={(selected) =>
                                selected || "Select Risk Level"
                              }
                              displayEmpty
                              size='small'
                              sx={{ width: 150 }}
                              disabled={row.is_applicable == false}
                            >
                              <MenuItem value='' disabled>
                                {row.is_applicable === false
                                  ? "Not Applicable"
                                  : "Select the Risk Level"}
                              </MenuItem>
                              <MenuItem value='Low'>Low</MenuItem>
                              <MenuItem value='Medium'>Medium</MenuItem>
                              <MenuItem value='High'>High</MenuItem>
                            </Select>
                          </TableCell>

                          <TableCell sx={{ verticalAlign: "top" }}>
                            <TextField
                              disabled={row.is_applicable == false}
                              value={row.remarks}
                              onChange={(e) =>
                                handleRemarksChange(index, e.target.value)
                              }
                              placeholder='Optional'
                              multiline
                              minRows={1}
                              maxRows={3}
                              size='small'
                              sx={{ width: 180 }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  )}
                </Table>
              </TableContainer>
            ) : isEditable && (riskData?.length ?? 0) == 0 ? (
              <TableContainer sx={{ border: "1px solid #DDDEE0" }}>
                <Table>
                  <TableHead sx={{ bgcolor: "#F5F5F5" }}>
                    <TableRow>
                      <TableCell>Process</TableCell>
                      <TableCell>Identified risk</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        Applicable <span style={{ color: "#E63946" }}>*</span>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        Risk level <span style={{ color: "#E63946" }}>*</span>
                      </TableCell>
                      <TableCell>Observation</TableCell>
                    </TableRow>
                  </TableHead>

                  {loading ? (
                    <TableBody>
                      <TableRow>
                        <TableCell colSpan={5} align='center'>
                          <CircularProgress />
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  ) : (
                    <TableBody>
                      {defaultRiskData?.map((row, index) => (
                        <TableRow key={index}>
                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {row.process_name}
                          </TableCell>

                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {row.identified_risk}
                          </TableCell>

                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            <Select
                              value={row.is_applicable ?? ""}
                              onChange={(e) =>
                                handleDefaultRiskChange(
                                  index,
                                  "is_applicable",
                                  e.target.value,
                                )
                              }
                              displayEmpty
                              size='small'
                              sx={{ width: 150 }}
                              renderValue={(selected) => {
                                if (selected === true) return "Yes";
                                if (selected === false) return "No";
                                return "Select Status";
                              }}
                            >
                              <MenuItem value='' disabled>
                                Select the Status
                              </MenuItem>

                              <MenuItem value={true}>Yes</MenuItem>
                              <MenuItem value={false}>No</MenuItem>
                            </Select>
                          </TableCell>

                          <TableCell>
                            <Select
                              value={row.risk_level}
                              onChange={(e) =>
                                handleDefaultRiskChange(
                                  index,
                                  "risk_level",
                                  e.target.value,
                                )
                              }
                              disabled={row.is_applicable == false}
                              renderValue={(selected) =>
                                selected || "Select the Risk Level"
                              }
                              displayEmpty
                              size='small'
                              sx={{ width: 150 }}
                            >
                              <MenuItem value='' disabled>
                                {row.is_applicable == false
                                  ? "Not Applicable"
                                  : "Select the Risk Level"}
                              </MenuItem>
                              <MenuItem value='Low'>Low</MenuItem>
                              <MenuItem value='Medium'>Medium</MenuItem>
                              <MenuItem value='High'>High</MenuItem>
                            </Select>
                          </TableCell>

                          <TableCell sx={{ verticalAlign: "top" }}>
                            <TextField
                              disabled={row.is_applicable == false}
                              value={row.remarks}
                              onChange={(e) =>
                                handleDefaultRiskChange(
                                  index,
                                  "remarks",
                                  e.target.value,
                                )
                              }
                              placeholder='Optional'
                              multiline
                              minRows={1}
                              maxRows={3}
                              size='small'
                              sx={{ width: 180 }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  )}
                </Table>
              </TableContainer>
            ) : !isEditable && (riskData?.length ?? 0) > 0 ? (
              <TableContainer sx={{ border: "1px solid #DDDEE0" }}>
                <Table>
                  <TableHead sx={{ bgcolor: "#F5F5F5" }}>
                    <TableRow>
                      <TableCell>Process</TableCell>
                      <TableCell>Identified risk</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        Applicable <span style={{ color: "#E63946" }}>*</span>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        Risk level <span style={{ color: "#E63946" }}>*</span>
                      </TableCell>
                      <TableCell>Observation</TableCell>
                    </TableRow>
                  </TableHead>

                  {loading ? (
                    <TableBody>
                      <TableRow>
                        <TableCell colSpan={5} align='center'>
                          <CircularProgress />
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  ) : (
                    <TableBody>
                      {riskData?.map((row, index) => (
                        <TableRow key={index}>
                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {row.process_name}
                          </TableCell>

                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {row.identified_risk}
                          </TableCell>

                          <TableCell>
                            {row.is_applicable === true ||
                            row.is_applicable === "Yes"
                              ? "Yes"
                              : "No"}
                          </TableCell>

                          <TableCell>
                            {row.is_applicable === true ||
                            row.is_applicable === "Yes"
                              ? row.risk_level || "-"
                              : "Not Applicable"}
                          </TableCell>

                          <TableCell>{row.remarks || "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  )}
                </Table>
              </TableContainer>
            ) : (
              <TableContainer sx={{ border: "1px solid #DDDEE0" }}>
                <Table>
                  <TableHead sx={{ bgcolor: "#F5F5F5" }}>
                    <TableRow>
                      <TableCell>Process</TableCell>
                      <TableCell>Identified risk</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        Applicable <span style={{ color: "#E63946" }}>*</span>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        Risk level <span style={{ color: "#E63946" }}>*</span>
                      </TableCell>
                      <TableCell>Observation</TableCell>
                    </TableRow>
                  </TableHead>

                  {loading ? (
                    <TableBody>
                      <TableRow>
                        <TableCell colSpan={5} align='center'>
                          <CircularProgress />
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  ) : (
                    <TableBody>
                      <TableRow>
                        <TableCell colSpan={5} align='center'>
                          "No Data Available"
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  )}
                </Table>
              </TableContainer>
            )}
          </Grid>

          {/* Your Next Action Section */}

          {isEditable ? (
            <>
              <Grid container spacing={3}>
                <Grid size={{ lg: 12, xs: 12, md: 12, sm: 12 }} sx={{ mt: 3 }}>
                  <Typography
                    variant='body2'
                    sx={{
                      fontSize: "14px",
                      fontWeight: 600,
                      color: "#000",
                      mb: 1.5,
                    }}
                  >
                    Comments
                  </Typography>

                  <TextField
                    value={comments}
                    onChange={(e) => {
                      setComments(e.target.value);
                      setErrorMessage("");
                    }}
                    placeholder='Enter the Comments'
                    multiline
                    rows={4}
                    variant='outlined'
                    fullWidth
                  />
                </Grid>
              </Grid>

              {/* Action Buttons */}
              <Grid
                container
                spacing={1.5}
                sx={{ mt: 3, justifyContent: "center" }}
              >
                <Grid item xs={12} sm='auto'>
                  <Button
                    disabled={
                      (isEditable &&
                        (riskData?.length ?? 0) > 0 &&
                        riskData.some(
                          (row) =>
                            row.is_applicable == null ||
                            row.is_applicable === "" ||
                            (row.is_applicable === true && !row.risk_level),
                        )) ||
                      (isEditable &&
                        (riskData?.length ?? 0) === 0 &&
                        defaultRiskData.some(
                          (row) =>
                            row.is_applicable == null ||
                            row.is_applicable === "" ||
                            (row.is_applicable === true && !row.risk_level),
                        ))
                    }
                    variant='outlined'
                    onClick={() => handleSubmit("COMPLETED")}
                    sx={{
                      ...buttonStyle,
                      bgcolor: "#E63946",
                      color: "white",
                      border: "1.5px solid #E63946",
                      "&.Mui-disabled": {
                        bgcolor: "#ccc",
                        color: "#666",
                        border: "1.5px solid #ccc",
                      },
                    }}
                  >
                    Mark as complete
                  </Button>
                </Grid>
                <Grid item xs={12} sm='auto'>
                  <Button
                    variant='outlined'
                    onClick={() => {
                      setModal(true);
                    }}
                    // disabled={
                    //   !riskData?.some(
                    //     (item) => item.status?.trim() || item.riskLevel?.trim(),
                    //   )
                    // }
                    sx={{
                      ...buttonStyle,
                      color: "#E63946",
                      border: "1.5px solid #E63946",
                      "&.Mui-disabled": {
                        color: "#999",
                        border: "1.5px solid #ccc",
                      },
                    }}
                  >
                    Return to vendor
                  </Button>
                </Grid>

                <Grid item xs={12} sm='auto'>
                  <Button
                    variant='outlined'
                    onClick={() => handleSubmit("DRAFT")}
                    sx={{
                      ...buttonStyle,
                      color: "#E63946",
                      border: "1.5px solid #E63946",
                      "&.Mui-disabled": {
                        color: "#999",
                        border: "1.5px solid #ccc",
                      },
                    }}
                  >
                    Save as Draft
                  </Button>
                </Grid>
              </Grid>
            </>
          ) : (
            <Grid sx={{ mt: 3, display: "flex", gap: 2 }}>
              <br />
              <Typography
                sx={{
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#000",
                  mb: 1.5,
                }}
              >
                {" "}
                Comments
              </Typography>
              <Typography
                sx={{
                  fontSize: "14px",

                  color: "#000",
                  mb: 1.5,
                }}
              >
                {allriskAssesmentData?.data?.assessment?.comments}
              </Typography>
            </Grid>
          )}
          {/* allriskAssesmentData?.headers?.[0]?.assessmentStatus !==
            "DRAFT" ? (
            <Grid sx={{ mt: 2, display: "flex", gap: 2 }}>
              <Typography
                sx={{
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#000",
                  mb: 1.5,
                }}
              >
                {" "}
                Decision :{" "}
              </Typography>
              <Typography
                sx={{
                  fontSize: "14px",
                  color: "#000",
                  mb: 1.5,
                }}
              >
                {" "}
                {allriskAssesmentData?.headers?.[0]?.assessmentStatus ===
                "SUBMITTED"
                  ? "Submitted"
                  : allriskAssesmentData?.headers?.[0]?.assessmentStatus ===
                      "RESUBMITTED"
                    ? "Returned to Prospect"
                    : allriskAssesmentData?.headers?.[0]?.assessmentStatus ===
                        "REJECTED"
                      ? "Rejected Prospect"
                      : allriskAssesmentData?.headers?.[0]?.assessmentStatus}
              </Typography>
              <br />
              <Typography
                sx={{
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#000",
                  mb: 1.5,
                }}
              >
                {" "}
                Comments :
              </Typography>
              <Typography
                sx={{
                  fontSize: "14px",
 
                  color: "#000",
                  mb: 1.5,
                }}
              >
                {" "}
                {allriskAssesmentData?.headers?.[0]?.comments}
              </Typography>
            </Grid>
          ) : (
            ""
          )} */}

          <Grid sx={{ mt: 2 }}>
            {/* Error Alert */}
            {errorMessage && (
              <Alert
                severity='error'
                sx={{ mb: 3, backgroundColor: "#ffebee", borderRadius: 1 }}
                onClose={() => setErrorMessage("")}
              >
                {errorMessage}
              </Alert>
            )}
          </Grid>
        </Box>
      )}
      <Modal
        open={modal}
        aria-labelledby='modal-modal-title'
        aria-describedby='modal-modal-description'
      >
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "calc(100% - 32px)",

            height: "calc(100vh - 32px)",
            maxHeight: 680,
          }}
        >
          <ReturnRevaluationModal
            onClose={() => setModal(false)}
            revaluation_id={props.revaluation_id}
            email={props.email}
          />
        </Box>
      </Modal>
    </div>
  );
}
