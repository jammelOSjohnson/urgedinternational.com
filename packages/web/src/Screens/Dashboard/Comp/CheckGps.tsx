import { Alert } from "@mui/lab";
import clsx from "clsx";
import React, { useEffect, useState } from "react";
import { Link, useHistory } from "react-router-dom";
import { useAppData } from "../../../Context/AppDataContext";
import MapContainer from "../MapContainer";
import {
  readAddressResult,
  readGpsChecked,
  readGpsInside,
  writeAddressResult,
} from "../../../utils/geofenceSession";
import {
  buildDeliveryAddressKey,
  canDismissLocationModal,
  hasNonEmpty,
  isProfileIncomplete,
} from "../../../utils/profileCompleteness";
import {
  Button,
  Fade,
  FormControl,
  Grid,
  Modal,
  TextField,
  Theme,
  Backdrop,
  Typography,
} from "@mui/material";
import { makeStyles, createStyles } from "@mui/styles";

interface NoGps {
  open: boolean;
  open2: boolean;
  open3: boolean;
  errorMessage: string;
}

interface State {
  ContactNumber: string;
  Email: string;
  FullName: string;
  AddressLine1: string;
  AddressLine2: string;
  City: string;
}

interface Props {
  setLoading: any;
}

function buildGeocodeAddress(line1?: string, line2?: string): string {
  return [line1, line2]
    .map((s) => (s ?? "").trim())
    .filter(Boolean)
    .join(" ");
}

const useStyles = makeStyles((theme: Theme) =>
  createStyles({
    root: {
      padding: "0% 5% 0% 5%",
      // borderRadius: "22px"
      borderRadius: "22px",
      "& .MuiInputBase-root": {
        color: "#9B9B9B ",
        borderColor: "#888888",
        border: "0.1px dotted",
      },
      "& .MuiSelect-select:$focus": {
        backgroundColor: "inherit",
        color: "#9B9B9B",
      },
      "& .MuiFormLabel-root": {
        fontWeight: 700,
        fontSize: "1.2rem",
      },
      "& .MuiInputLabel-root.Mui-focused": {
        color: "#9B9B9B",
      },
    },
    gridRoot: {
      padding: "0px",
      width: "95%",
      marginLeft: "auto",
      marginRight: "auto",
    },
    main: {
      padding: 0,
      backgroundImage: "url(Images/FoodPortalBackground.png)",
    },
    content: {
      flexGrow: 1,
      padding: theme.spacing(3),
    },
    addOrgBtn: {
      background: theme.palette.primary.light,
      color: "#FFF",
    },
    modal: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    paper: {
      backgroundColor: theme.palette.primary.contrastText,
      border: "2px solid #000",
      boxShadow: theme.shadows[5],
      padding: theme.spacing(2, 4, 3),
      minWidth: "50%",
      maxWidth: "400px",
      borderRadius: "20px",
      borderColor: theme.palette.primary.light,
      position: "relative",
    },
    cartIcon: {
      position: "absolute",
      top: 18,
      right: 10,
    },
    formControl: {
      margin: theme.spacing(1),
      minWidth: 120,
      marginLeft: "0px",
    },
    Button: {
      backgroundColor: "#FF5E14",
      border: "1.21951px solid #FFFFFF",
      height: "41px",
      width: "130px",
      borderRadius: 15,
    },
    Button2: {
      backgroundColor: theme.palette.primary.main,
      border: "1.21951px solid #FFFFFF",
      height: "41px",
      width: "113px",
      borderRadius: 36,
      color: "#FFF",
    },
    btnfonts: {
      fontFamily: "PT Sans",
      fontSize: "13px",
      lineHeight: "16.82px",
      fontWeight: "bolder",
      color: "#FAFAFA",
      textTransform: "none",
    },
    alert: {
      marginBottom: "5%",
    },
  }),
);

export const CheckGps: React.FC<Props> = function CheckGps({ setLoading }) {
  const classes = useStyles();
  var { value } = useAppData();
  var history = useHistory();
  var location = history.location;
  var referralPath = location.pathname;

  var { userInfo, UpdateUserInfo, generalLocation, targetLocation } = value;
  var coords = [
    { lat: 17.862452783274218, lng: -77.23639526977539 },
    { lat: 17.867027547705508, lng: -77.22970047607421 },
    { lat: 17.87013178508555, lng: -77.22523728027343 },
    { lat: 17.876013349305136, lng: -77.22214737548828 },
    { lat: 17.88483533051143, lng: -77.22540894165039 },
    { lat: 17.89218664670124, lng: -77.22935715332031 },
    { lat: 17.90427481565215, lng: -77.23313370361328 },
    { lat: 17.915055460439493, lng: -77.23364868774414 },
    { lat: 17.921915529370207, lng: -77.22764053955078 },
    { lat: 17.93171516703546, lng: -77.22420731201171 },
    { lat: 17.931225198031044, lng: -77.22008743896484 },
    { lat: 17.930408580010674, lng: -77.21459427490234 },
    { lat: 17.929755282882773, lng: -77.2066978515625 },
    { lat: 17.92779537703784, lng: -77.18633393476061 },
    { lat: 17.92599877762573, lng: -77.1804974479442 },
    { lat: 17.934001671127607, lng: -77.17294434735827 },
    { lat: 17.940371062512373, lng: -77.17260102460436 },
    { lat: 17.94755676732203, lng: -77.17483262250475 },
    { lat: 17.95599167057216, lng: -77.17620591352038 },
    { lat: 17.96236027017859, lng: -77.17753119808778 },
    { lat: 17.96236027017859, lng: -77.17976279598817 },
    { lat: 17.96023742913794, lng: -77.18491263729676 },
    { lat: 17.961870386047654, lng: -77.19383902889832 },
    { lat: 17.96562612968135, lng: -77.2063703094159 },
    { lat: 17.97117795230354, lng: -77.21684165341004 },
    { lat: 17.974443648811068, lng: -77.22319312435731 },
    { lat: 17.981954521597256, lng: -77.22611136776551 },
    { lat: 17.99425027689381, lng: -77.23023124081239 },
    { lat: 18.007147739754515, lng: -77.23433859353429 },
    { lat: 18.015636694018298, lng: -77.23657019143468 },
    { lat: 18.02053398158723, lng: -77.23708517556554 },
    { lat: 18.020860462583922, lng: -77.24257833962804 },
    { lat: 18.021023702855295, lng: -77.24652655129796 },
    { lat: 18.01971777644781, lng: -77.25047476296788 },
    { lat: 18.016942650682616, lng: -77.25459463601476 },
    { lat: 18.013351246561335, lng: -77.25940115456945 },
    { lat: 18.007474245556644, lng: -77.26403601174718 },
    { lat: 18.001597048589822, lng: -77.27399237161046 },
    { lat: 17.994087011824647, lng: -77.28137381081945 },
    { lat: 17.986413383144694, lng: -77.29047186379796 },
    { lat: 17.98461737930594, lng: -77.29974157815343 },
    { lat: 17.980698762041577, lng: -77.30632670428857 },
    { lat: 17.97873942079002, lng: -77.31817133929833 },
    { lat: 17.976616776563944, lng: -77.32589610126122 },
    { lat: 17.972861266582456, lng: -77.33087428119286 },
    { lat: 17.96453354657696, lng: -77.3329342177163 },
    { lat: 17.96061448370187, lng: -77.33447917010888 },
    { lat: 17.954735726460253, lng: -77.3358524611245 },
    { lat: 17.948366852206146, lng: -77.33619578387841 },
    { lat: 17.94265100056745, lng: -77.33653910663232 },
    { lat: 17.93579173486814, lng: -77.33653910663232 },
    { lat: 17.928605552375455, lng: -77.33568079974755 },
    { lat: 17.92321572412226, lng: -77.33516581561669 },
    { lat: 17.91945908017353, lng: -77.33344920184716 },
    { lat: 17.917499060406673, lng: -77.32761271503075 },
    { lat: 17.916355705530886, lng: -77.31954463031396 },
    { lat: 17.914885666994387, lng: -77.30993159320458 },
    { lat: 17.914885666994387, lng: -77.30358012225732 },
    { lat: 17.929912152704475, lng: -77.29276545550927 },
    { lat: 17.93856813634327, lng: -77.29207881000146 },
    { lat: 17.94706038811354, lng: -77.29053385760888 },
    { lat: 17.946243843155717, lng: -77.28984721210107 },
    { lat: 17.94689707942351, lng: -77.28366740253075 },
    { lat: 17.94689707942351, lng: -77.27422602679833 },
    { lat: 17.94608053371187, lng: -77.26495631244286 },
    { lat: 17.945590604475775, lng: -77.2589481642495 },
    { lat: 17.939058085023788, lng: -77.25002177264794 },
    { lat: 17.93513845760386, lng: -77.24899180438622 },
    { lat: 17.932198680081093, lng: -77.24899180438622 },
    { lat: 17.92615565077495, lng: -77.24899180438622 },
    { lat: 17.91994908172759, lng: -77.24813349750146 },
    { lat: 17.916682379105264, lng: -77.2476185133706 },
    { lat: 17.91161887103798, lng: -77.24727519061669 },
    { lat: 17.907861981262222, lng: -77.24727519061669 },
    { lat: 17.90149142102272, lng: -77.24590189960107 },
    { lat: 17.89855108527332, lng: -77.24555857684716 },
    { lat: 17.89234354977092, lng: -77.24573023822411 },
    { lat: 17.890383230288194, lng: -77.24487193133935 },
    { lat: 17.88646252637189, lng: -77.24401362445458 },
    { lat: 17.88205163096784, lng: -77.24349864032372 },
    { lat: 17.878620858793475, lng: -77.24281199481591 },
    { lat: 17.87437314428871, lng: -77.24264033343896 },
    { lat: 17.872576003731417, lng: -77.24298365619286 },
    { lat: 17.869798568935522, lng: -77.24195368793114 },
    { lat: 17.867511237097325, lng: -77.24126704242333 },
    { lat: 17.864815415354528, lng: -77.24040873553857 },
    { lat: 17.863916799021514, lng: -77.23869212176902 },
    { lat: 17.86294591977265, lng: -77.23697550799949 },
    { lat: 17.862700840464154, lng: -77.23671801593406 },
    { lat: 17.862621763081062, lng: -77.23659332624848 },
    { lat: 17.862529858212387, lng: -77.23649140230592 },
    { lat: 17.862489011588853, lng: -77.23648067346986 },
    { lat: 17.862443059126143, lng: -77.23643775812562 },
    { lat: 17.862452783274218, lng: -77.23639526977539 },
  ];

  var turnOnGps = function () {
    const successCallback = (position) => {
      //console.log(position);
    };

    const errorCallback = (error) => {
      //console.log(error);
    };

    navigator.geolocation.getCurrentPosition(successCallback, errorCallback);
  };

  const [gpsCheck, setgpsCheck] = React.useState<NoGps>({
    open3: false,
    open2: false,
    open: false,
    errorMessage: `Please Click ${(
      <a href={history.location.pathname} onClick={turnOnGps}></a>
    )} To Turn On GPS.`,
  });

  var [error, setError] = useState("");
  var [success, setSuccess] = useState("");
  var [loading, setLoading2] = useState(false);

  const [values, setValues] = React.useState<State>({
    ContactNumber: "",
    Email: "",
    FullName: "",
    AddressLine1: "",
    AddressLine2: "",
    City: "",
  });

  var handleSubmit = async function handleSubmit(event) {
    event.preventDefault();
    //prevents default form refresh
    //console.log("I am inside fuction");
    try {
      setSuccess("");
      setError("");
      setLoading2(true);
      const needsName = !(userInfo?.fullName ?? "").trim();
      const submitName = (values.FullName || userInfo?.fullName || "").trim();
      if (needsName && submitName === "") {
        setError("Please enter your full name");
        setLoading2(false);
      } else if ((values.AddressLine1 ?? "").trim() === "") {
        setError("Please enter delivery address");
        setLoading2(false);
      } else if ((values.ContactNumber ?? "").trim() === "") {
        setError("Please enter contact number");
        setLoading2(false);
      } else {
        const nextValues = {
          ...values,
          FullName: submitName,
          Email: values.Email || userInfo?.email || "",
          AddressLine2: values.AddressLine2 || userInfo?.addressLine2 || "",
          City: values.City || userInfo?.city || "",
        };
        setValues(nextValues);
        getCoords(
          buildGeocodeAddress(nextValues.AddressLine1, nextValues.AddressLine2),
          nextValues,
        );
        setLoading2(false);
      }
    } catch (err) {
      //console.log(err)
    }
  };

  var getCoords = function getCoords(Address, submitValues?: State) {
    // @ts-ignore
    var geocoder = new google.maps.Geocoder();

    // @ts-ignore
    geocoder.geocode({ address: Address }, function (results, status) {
      // @ts-ignore
      if (status == google.maps.GeocoderStatus.OK) {
        var latitude =
          results !== null ? results[0].geometry.location.lat() : 0;
        var longitude =
          results !== null ? results[0].geometry.location.lng() : 0;
        // console.log(`${latitude},${longitude}`);
        checkFence(coords, latitude, longitude, Address, submitValues);
      } else {
        console.log(status);
        setError("We can't deliver to this address.");
      }
    });
  };

  var checkFence = async function checkFence(
    polygonCoords,
    lat,
    lng,
    address,
    submitValues?: State,
  ) {
    if (!gpsCheck.open3) {
      //console.log("here")
      var polygon = new window.google.maps.Polygon({
        paths: polygonCoords,
      });

      const contains = window.google.maps.geometry.poly.containsLocation(
        new window.google.maps.LatLng(lat, lng),
        polygon,
      );

      //console.log(contains)

      if (contains) {
        if (address) writeAddressResult(address, true);
        //console.log(document.location.pathname);
        //console.log(setLoading);
        if (setLoading !== "none" && setLoading !== undefined) {
          setLoading(false);
        }
        if (!gpsCheck.open3) {
          setgpsCheck({ ...gpsCheck, open3: true });
        }
        const payloadValues = submitValues ?? {
          ...values,
          FullName: (values.FullName || userInfo?.fullName || "").trim(),
          Email: values.Email || userInfo?.email || "",
          AddressLine2: values.AddressLine2 || userInfo?.addressLine2 || "",
          City: values.City || userInfo?.city || "",
        };
        await UpdateUserInfo(value, payloadValues)
          .then(async function (res1) {
            if (res1) {
              setSuccess("We can deliver to this address.");
              setTimeout(() => {
                setSuccess("");
                // Force close: submit just saved required fields; userInfo closure may still be stale.
                handleClose(true);
              }, 3000);
            } else {
              setError("Unable to update address at this time.");
            }
          })
          .catch(function (err) {
            //console.log(err);
            setError("Unable to update address at this time.");
          });
      } else {
        setError("We can't deliver to this address.");
      }
    }
  };

  const hasFullName = hasNonEmpty(userInfo?.fullName);
  const profileIncomplete = isProfileIncomplete(userInfo);
  const mayDismissModal = canDismissLocationModal(userInfo);

  const handleClose = (force = false) => {
    if (setLoading !== "none" && setLoading !== undefined) {
      setLoading(false);
    }
    if (!force && !canDismissLocationModal(userInfo)) {
      return;
    }
    setgpsCheck({ ...gpsCheck, open2: false });
  };

  const handleChange4 =
    (prop: keyof State) => (event: React.ChangeEvent<HTMLInputElement>) => {
      //console.log(values);
      //console.log(userInfo)
      if (prop === "AddressLine1") {
        //console.log("updating");
        setValues({
          ...values,
          Email: userInfo.email,
          FullName: userInfo.fullName,
          [prop]: event.target.value,
          AddressLine2: userInfo.addressLine2,
          City: userInfo.city,
        });
      } else {
        //console.log("all is well");
        setValues({ ...values, [prop]: event.target.value });
      }

      //console.log(values);
    };

  const addressKey = buildDeliveryAddressKey(userInfo);
  const cachedAddress = addressKey ? readAddressResult(addressKey) : undefined;
  const mapsReady =
    typeof window !== "undefined" && !!window.google?.maps?.Geocoder;
  const inClarendon =
    generalLocation !== undefined &&
    targetLocation !== undefined &&
    generalLocation === "Clarendon";
  const gpsChecked = !addressKey && readGpsChecked();
  // Incomplete profiles must re-run the check / show the modal — ignore stale skip cache
  const skipMap =
    !profileIncomplete &&
    (cachedAddress === true ||
      (cachedAddress === false && mapsReady) ||
      (gpsChecked && (readGpsInside() || mapsReady)));

  useEffect(() => {
    if (!userInfo?._id) return;
    if (profileIncomplete) {
      setgpsCheck((prev) => (prev.open2 ? prev : { ...prev, open2: true }));
      setValues((prev) => ({
        ...prev,
        FullName: prev.FullName || userInfo.fullName || "",
        Email: prev.Email || userInfo.email || "",
        ContactNumber: prev.ContactNumber || userInfo.contactNumber || "",
        AddressLine1: prev.AddressLine1 || userInfo.addressLine1 || "",
        AddressLine2: prev.AddressLine2 || userInfo.addressLine2 || "",
        City: prev.City || userInfo.city || "",
      }));
      return;
    }
    const addressOutside = cachedAddress === false;
    const gpsOutside = gpsChecked && !readGpsInside();
    if (!addressOutside && !gpsOutside) return;
    setgpsCheck((prev) => (prev.open2 ? prev : { ...prev, open2: true }));
  }, [
    userInfo?._id,
    profileIncomplete,
    cachedAddress,
    gpsChecked,
    userInfo?.fullName,
    userInfo?.email,
    userInfo?.contactNumber,
    userInfo?.addressLine1,
    userInfo?.addressLine2,
    userInfo?.city,
  ]);

  return (
    <>
      <Grid
        container
        direction="row"
        spacing={1}
        className={classes.root}
        alignItems="center"
      >
        <Grid item xs={12}>
          {inClarendon && !skipMap && (
            <MapContainer
              setLoading={setLoading}
              setgpsCheck={setgpsCheck}
              gpsCheck={gpsCheck}
              userInfo={userInfo}
            />
          )}
        </Grid>
      </Grid>
      <Modal
        aria-labelledby="transition-modal-title"
        aria-describedby="transition-modal-description"
        className={classes.modal}
        open={gpsCheck.open2}
        onClose={(_e, reason) => {
          if (
            !mayDismissModal &&
            (reason === "backdropClick" || reason === "escapeKeyDown")
          ) {
            return;
          }
          handleClose();
        }}
        disableEscapeKeyDown={!mayDismissModal}
        closeAfterTransition
        BackdropComponent={Backdrop}
        BackdropProps={{
          timeout: 500,
        }}
      >
        <Fade in={gpsCheck.open2}>
          <div className={clsx(classes.paper, "modalMobile")}>
            <h3
              id="transition-modal-title"
              style={{ textAlign: "center", color: "#F7B614" }}
            >
              TYPE YOUR LOCATION
            </h3>
            {mayDismissModal && (
              <Link
                to={referralPath}
                className={classes.cartIcon}
                onClick={() => handleClose()}
              >
                <img src="Images/CartCloseIcon.png" alt="closemodal" />
              </Link>
            )}
            <br />
            <Grid
              container
              direction="row"
              spacing={1}
              className={classes.root}
              alignItems="center"
            >
              <Grid item xs={12}>
                <form autoComplete="off">
                  <Grid
                    container
                    direction="row"
                    spacing={1}
                    className={classes.root}
                    alignItems="center"
                  >
                    <Grid item xs={12}>
                      <Typography variant={"caption"}>
                        Please enter your delivery address to verify that we
                        operate in your area.
                      </Typography>
                    </Grid>
                    {!hasFullName && (
                      <Grid item xs={12}>
                        <TextField
                          id="gps-fullname"
                          label="Enter Full Name"
                          value={values.FullName}
                          onChange={handleChange4("FullName")}
                          variant="outlined"
                          placeholder="Eg. Jane Doe"
                          helperText="Eg. Jane Doe"
                          fullWidth
                        />
                      </Grid>
                    )}
                    <Grid item xs={12}>
                      <TextField
                        id="outlined-multiline-static1"
                        label="Enter Delivery Address Here"
                        // multiline
                        // rows={4}
                        value={values.AddressLine1}
                        onChange={handleChange4("AddressLine1")}
                        variant="outlined"
                        placeholder="Eg. 101 Top Hill, Hayes"
                        helperText="Eg. 101 Top Hill, Hayes"
                        fullWidth
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        id="outlined-multiline-static1"
                        label="Enter Contant Number"
                        // multiline
                        // rows={4}
                        value={values.ContactNumber}
                        onChange={handleChange4("ContactNumber")}
                        variant="outlined"
                        placeholder="Eg. 876-123-1234"
                        helperText="Eg. 876-123-1234"
                        fullWidth
                      />
                    </Grid>
                    <Grid item xs={12} style={{ textAlign: "center" }}>
                      <Button
                        variant="contained"
                        style={{
                          backgroundColor: "#F7B614",
                          fontFamily: "PT Sans",
                        }}
                        color="secondary"
                        size="small"
                        className={`${classes.Button} ${classes.btnfonts}`}
                        onClick={handleSubmit}
                        type="button"
                        fullWidth
                        disabled={loading}
                      >
                        Submit Address
                      </Button>
                    </Grid>
                    <Grid item xs={12}>
                      {error && (
                        <Alert
                          variant="filled"
                          severity="error"
                          className={classes.alert}
                        >
                          {error}
                        </Alert>
                      )}
                      {success && (
                        <Alert
                          variant="filled"
                          severity="success"
                          className={classes.alert}
                        >
                          {success}
                        </Alert>
                      )}
                    </Grid>
                  </Grid>
                </form>
              </Grid>
            </Grid>
          </div>
        </Fade>
      </Modal>
    </>
  );
};

export default CheckGps;
